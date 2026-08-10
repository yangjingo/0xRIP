import { describe, expect, test } from 'bun:test'

async function source(path: string) {
  return Bun.file(new URL(`../../${path}`, import.meta.url)).text()
}

describe('persistent backend deployment', () => {
  test('starts the Bun API directly without a CLI authentication launcher', async () => {
    const packageJson = JSON.parse(await source('package.json'))
    expect(packageJson.scripts.start).toBe('bun run src/server/index.ts')
    expect(await Bun.file(new URL('../../scripts/start.ts', import.meta.url)).exists()).toBe(false)
  })

  test('uses free Render compute with a linked free PostgreSQL database', async () => {
    const blueprint = await source('render.yaml')
    expect(blueprint).toContain('name: 0xrip-demo-api')
    expect(blueprint).toContain('branch: demo/free-postgres')
    expect(blueprint).toContain('plan: free')
    expect(blueprint).toMatch(/key: DATABASE_URL\s+fromDatabase:/)
    expect(blueprint).not.toContain('mountPath:')
    expect(blueprint).toContain('name: 0xrip-demo-db')
    expect(blueprint).toContain('key: PI_PROVIDER')
    expect(blueprint).toContain('key: PI_MODEL')
    expect(blueprint).toMatch(/key: PI_API_KEY\s+sync: false/)
    expect(blueprint).not.toMatch(/PI_API_KEY:\s+\S+/)
  })

  test('selects PGlite locally and postgres.js remotely without changing HTTP adapters', async () => {
    const client = await source('src/server/db/client.ts')
    expect(client).toContain("from '@electric-sql/pglite'")
    expect(client).toContain("from 'postgres'")
    expect(client).toContain('process.env.DATABASE_URL')
    expect(client).not.toContain("from 'bun:sqlite'")
    expect(await source('src/client/api/client.ts')).not.toContain('DATABASE_URL')
  })

  test('binds publicly and exposes the configured health route', async () => {
    const entry = await source('src/server/index.ts')
    const app = await source('src/server/app.ts')
    const blueprint = await source('render.yaml')
    expect(entry).toContain("hostname: '0.0.0.0'")
    expect(app).toContain("path === '/health'")
    expect(blueprint).toContain('healthCheckPath: /health')
  })
})

describe('Vercel frontend deployment', () => {
  test('uses a deterministic Bun and Vite build contract', async () => {
    const config = JSON.parse(await source('vercel.json'))

    expect(config.framework).toBe('vite')
    expect(config.bunVersion).toBe('1.x')
    expect(config.installCommand).toBe('bun install --frozen-lockfile')
    expect(config.buildCommand).toBe('bun run build')
    expect(config.outputDirectory).toBe('dist')
  })

  test('serves deep SPA routes while caching fingerprinted assets immutably', async () => {
    const config = JSON.parse(await source('vercel.json'))
    const assetHeaders = config.headers.find(
      (entry: { source: string }) => entry.source === '/assets/(.*)',
    )

    expect(config.rewrites).toContainEqual({
      source: '/(.*)',
      destination: '/index.html',
    })
    expect(assetHeaders.headers).toContainEqual({
      key: 'Cache-Control',
      value: 'public, max-age=31536000, immutable',
    })
  })

  test('skips backend-only rebuilds and excludes server state from uploads', async () => {
    const config = JSON.parse(await source('vercel.json'))
    const ignored = await source('.vercelignore')

    expect(config.ignoreCommand).toContain('src/client src/shared')
    expect(config.ignoreCommand).toContain('vercel.json .vercelignore')
    expect(config.ignoreCommand).not.toContain('src/server')
    expect(ignored).toContain('src/server')
    expect(ignored).toContain('.env')
    expect(ignored).toContain('*.db')
  })
})
