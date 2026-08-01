import { describe, expect, test } from 'bun:test'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))

async function source(path: string) {
  return Bun.file(new URL(`../../${path}`, import.meta.url)).text()
}

describe('module boundaries', () => {
  test('the process entry contains composition only', async () => {
    const entry = await source('src/server/index.ts')
    expect(entry).not.toContain('/api/')
    expect(entry).not.toContain('runMmx')
    expect(entry).not.toContain('db.select')
  })

  test('HTTP composition and route groups do not access storage or providers directly', async () => {
    const files = [
      'src/server/app.ts',
      'src/server/http/routes/graves.ts',
      'src/server/http/routes/summon.ts',
      'src/server/http/routes/dreams.ts',
      'src/server/http/routes/media.ts',
    ]
    for (const path of files) {
      const text = await source(path)
      expect(text).not.toMatch(/from ['"].*\/db\//)
      expect(text).not.toMatch(/from ['"].*services\/mmx/)
      expect(text).not.toContain('Bun.spawn')
    }
  })

  test('browser code only calls fetch through client/api', async () => {
    const files = await readdir(join(root, 'src/client'), { recursive: true })
    const offenders: string[] = []
    for (const relative of files) {
      const path = join('src/client', relative)
      if (!/\.(ts|tsx)$/.test(path) || path.includes(`${join('client', 'api')}${process.platform === 'win32' ? '\\' : '/'}`)) continue
      if ((await Bun.file(join(root, path)).text()).includes('fetch(')) offenders.push(path)
    }
    expect(offenders).toEqual([])
  })

  test('shared contracts do not depend on client or server modules', async () => {
    for (const path of ['src/shared/contracts.ts', 'src/shared/commands.ts']) {
      const text = await source(path)
      expect(text).not.toMatch(/from ['"]\.\.\/(client|server)/)
    }
  })
})
