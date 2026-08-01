import { describe, expect, test } from 'bun:test'

async function source(path: string) {
  return Bun.file(new URL(`../../${path}`, import.meta.url)).text()
}

describe('persistent backend deployment', () => {
  test('pins Bun, installs mmx-cli, and starts through the authenticated launcher', async () => {
    const packageJson = JSON.parse(await source('package.json'))
    expect(packageJson.scripts.start).toBe('bun run scripts/start.ts')
    expect(packageJson.dependencies['mmx-cli']).toBe('1.0.19')

    const launcher = await source('scripts/start.ts')
    expect(launcher).toContain("Bun.spawn(['mmx', 'auth', 'login', '--api-key', apiKey]")
    expect(launcher).toContain("await import('../src/server/index')")
    expect(launcher).not.toContain('console.log(apiKey)')
  })

  test('attaches SQLite and mmx state to the same Render persistent disk', async () => {
    const blueprint = await source('render.yaml')
    expect(blueprint).toContain('plan: starter')
    expect(blueprint).toContain('mountPath: /var/data')
    expect(blueprint).toContain('value: /var/data/0xrip.db')
    expect(blueprint).toContain('value: /var/data/mmx')
    expect(blueprint).toMatch(/key: MINIMAX_CN_API_KEY\s+sync: false/)
    expect(blueprint).not.toMatch(/MINIMAX_CN_API_KEY:\s+\S+/)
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
