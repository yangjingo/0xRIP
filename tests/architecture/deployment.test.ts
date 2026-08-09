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
