import { describe, expect, test } from 'bun:test'
import { readdir } from 'node:fs/promises'
import { DEFAULT_ROLES } from '../../src/role/catalog'
import { ContextManager } from '../../src/server/agent/context'
import { ROLES_DIR } from '../../src/server/runtime/paths'
import { getRoleSkillBody, listRoles } from '../../src/server/services/roles'

describe('bundled Role Agents', () => {
  test('keeps one catalog identity for every bundled Role Skill', async () => {
    const directories = (await readdir(ROLES_DIR, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
    const catalog = DEFAULT_ROLES.map((role) => role.slug).sort()
    expect(directories).toEqual(catalog)
    expect(new Set(DEFAULT_ROLES.map((role) => role.id)).size).toBe(DEFAULT_ROLES.length)
  })

  test('discovers all Role metadata and loads Skill bodies for Pi initialization', async () => {
    const roles = await listRoles()
    expect(roles).toHaveLength(DEFAULT_ROLES.length)
    expect(roles.map((role) => role.slug).sort()).toEqual(DEFAULT_ROLES.map((role) => role.slug).sort())
    for (const role of roles) {
      expect((await getRoleSkillBody(role.slug))?.length).toBeGreaterThan(100)
    }
    expect(await getRoleSkillBody('../outside')).toBeNull()
  })

  test('injects the selected Role Skill into the Pi Agent system prompt', async () => {
    const prompt = await new ContextManager().getSystemPrompt({
      id: '0xB0550001', name: 'Boss / 老板', epitaph: 'Authority leaves a pattern.',
      date: '2026-08-09', skillType: 'boss', position: [0, 5, 0], videoStatus: 'none',
    })
    expect(prompt).toContain('initialized through the Pi Agent SDK')
    expect(prompt).toContain('<role_skill>')
    expect(prompt).toContain('# Create Boss')
    expect(prompt).toContain('evolve_memory')
  })
})
