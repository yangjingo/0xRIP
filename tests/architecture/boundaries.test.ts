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
    expect(entry).not.toContain('Bun.spawn')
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
    for (const path of [
      'src/shared/commands.ts',
      'src/shared/contracts/graves.ts',
      'src/shared/contracts/media.ts',
      'src/shared/contracts/summon.ts',
    ]) {
      const text = await source(path)
      expect(text).not.toMatch(/from ['"]\.\.\/(client|server)/)
    }
  })

  test('the visible client is a single WebGL canvas without DOM overlays', async () => {
    const app = await source('src/client/app.tsx')
    const scene = await source('src/client/components/canvas/scene.tsx')
    const agent = await source('src/client/components/canvas/agent-npc.tsx')
    const terminal = await source('src/client/features/terminal/webgl-terminal.tsx')
    const texture = await source('src/client/features/terminal/terminal-texture.ts')

    expect(app.match(/<Canvas\b/g)).toHaveLength(1)
    expect(app).toContain('orthographic')
    for (const text of [app, scene, terminal]) {
      expect(text).not.toMatch(/<(?:div|main|header|aside|nav|button|input|textarea|section)\b/)
      expect(text).not.toContain('<Html')
    }
    expect(terminal).toContain('THREE.CanvasTexture')
    expect(texture).toContain('CanvasRenderingContext2D')
    expect(scene).toContain('<ImpossibleMonument')
    expect(scene).toContain('<AgentNpc')
    expect(scene).toContain('<PhotoMemoryDropTarget')
    expect(scene).toContain('<PhotoMemoryRitual')
    expect(scene).toContain('<WorldCamera')
    const camera = await source('src/client/components/canvas/world-camera.tsx')
    expect(camera).toContain('enabled={!terminalOpen}')
    expect(camera).toContain('TOUCH_ZOOM')
    expect(camera).toContain('nearestAuthoredView')
    expect(agent).toContain('useFrame')
    expect(agent).toContain('linkAgent(grave)')
    expect(texture).toContain('const terminalVisible = state.panelOpen')
    expect(texture).toContain('const panelGeometry = terminalPanelGeometry')
    expect(texture).toContain('terminalSizeControlAt')
    expect(terminal).toContain('createTextureCanvas(size.width, size.height)')
    expect(terminal).toContain('raycast={() => null}')
  })

  test('superseded mixed-responsibility modules stay removed', async () => {
    for (const path of [
      'CLAUDE.md',
      'src/shared/contracts.ts',
      'src/server/types.ts',
      'src/server/services/memory.ts',
      'scripts/start.ts',
      'src/client/components/ui/terminal.tsx',
      'src/client/hooks/suggestions.ts',
      'src/server/services/skills.ts',
    ]) {
      expect(await Bun.file(join(root, path)).exists()).toBe(false)
    }
  })

  test('bundled agent roles live under src/role and initialize through Pi context', async () => {
    const paths = await readdir(join(root, 'src/role'), { recursive: true })
    expect(paths.filter((path) => path.endsWith('SKILL.md'))).toHaveLength(12)
    const context = await source('src/server/agent/context.ts')
    const app = await source('src/server/app.ts')
    expect(context).toContain('getRoleSkillBody')
    expect(context).toContain('buildRolePrompt')
    expect(app).toContain('createRoleAgent')
    expect(await Bun.file(join(root, 'skills')).exists()).toBe(false)
  })

  test('the agent runtime has no CLI-backed tools', async () => {
    const files = await readdir(join(root, 'src/server/agent/tools'))
    expect(files.sort()).toEqual(['index.ts', 'memory.ts', 'types.ts'])
    for (const file of files) {
      const text = await Bun.file(join(root, 'src/server/agent/tools', file)).text()
      expect(text).not.toContain('Bun.spawn')
    }
  })
})
