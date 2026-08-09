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

  test('attaches SQLite state to the Render persistent disk', async () => {
    const blueprint = await source('render.yaml')
    expect(blueprint).toContain('plan: starter')
    expect(blueprint).toContain('mountPath: /var/data')
    expect(blueprint).toContain('value: /var/data/0xrip.db')
    expect(blueprint).toContain('key: PI_PROVIDER')
    expect(blueprint).toContain('key: PI_MODEL')
    expect(blueprint).toMatch(/key: PI_API_KEY\s+sync: false/)
    expect(blueprint).not.toMatch(/PI_API_KEY:\s+\S+/)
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
