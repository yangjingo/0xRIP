/** Role Skill discovery and Pi context loading. */

import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { DEFAULT_ROLE_BY_SLUG, type RoleRelation } from '../../role/catalog'
import { ROLES_DIR } from '../runtime/paths'

export interface RoleMeta {
  slug: string
  name: string
  description: string
  version: string
  userInvocable: boolean
  category: string
  relationType: RoleRelation
}

function parseFrontmatter(raw: string): { data: Record<string, string>; body: string } {
  const normalized = raw.replaceAll('\r\n', '\n')
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!match) return { data: {}, body: normalized }

  const data: Record<string, string> = {}
  const lines = match[1].split('\n')
  for (let index = 0; index < lines.length; index += 1) {
    const keyValue = lines[index]?.match(/^([\w-]+):\s*(.*)$/)
    if (!keyValue) continue
    const [, key, rawValue] = keyValue
    if (rawValue === '>' || rawValue === '|') {
      const block: string[] = []
      while (index + 1 < lines.length && /^\s+/.test(lines[index + 1] ?? '')) {
        block.push((lines[index + 1] ?? '').trim())
        index += 1
      }
      data[key] = block.join(' ').trim()
    } else {
      data[key] = rawValue.replace(/^['"]|['"]$/g, '').trim()
    }
  }
  return { data, body: match[2] }
}

let cachedRoles: RoleMeta[] | null = null

export async function listRoles(): Promise<RoleMeta[]> {
  if (cachedRoles) return cachedRoles
  const entries = await readdir(ROLES_DIR, { withFileTypes: true })
  const roles: RoleMeta[] = []

  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const definition = DEFAULT_ROLE_BY_SLUG.get(entry.name)
    if (!definition) continue
    let raw: string
    try {
      raw = await readFile(join(ROLES_DIR, entry.name, 'SKILL.md'), 'utf-8')
    } catch {
      continue
    }
    const { data } = parseFrontmatter(raw)
    roles.push({
      slug: entry.name,
      name: data.name ?? definition.name,
      description: data.description ?? definition.epitaph,
      version: data.version ?? '0.0.0',
      userInvocable: data['user-invocable'] === 'true',
      category: definition.category,
      relationType: definition.relationType,
    })
  }

  cachedRoles = roles.sort((left, right) => left.slug.localeCompare(right.slug))
  return cachedRoles
}

export async function getRoleSkillBody(slug: string): Promise<string | null> {
  if (!DEFAULT_ROLE_BY_SLUG.has(slug)) return null
  try {
    const raw = await readFile(join(ROLES_DIR, slug, 'SKILL.md'), 'utf-8')
    return parseFrontmatter(raw).body.trim() || null
  } catch {
    return null
  }
}

export function clearRoleCache(): void {
  cachedRoles = null
}
