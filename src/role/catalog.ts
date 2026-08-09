export type RoleRelation = 'human' | 'ai' | 'self'

export interface DefaultRoleDefinition {
  slug: string
  id: `0x${string}`
  name: string
  epitaph: string
  category: string
  relationType: RoleRelation
  position: [number, number, number]
}

/**
 * Stable world identities for the bundled Role Skills.
 *
 * Role identity is data, not provider state: changing Pi's model must never
 * change these IDs or detach their durable memories.
 */
export const DEFAULT_ROLES: readonly DefaultRoleDefinition[] = [
  {
    slug: 'immortal', id: '0xDEADBEEF', name: 'Satoshi',
    epitaph: 'The genesis block remains eternal.',
    category: 'Immortal / 永生', relationType: 'ai', position: [0, 5, 0],
  },
  {
    slug: 'boss', id: '0xB0550001', name: 'Boss / 老板',
    epitaph: 'Authority leaves a pattern in every decision.',
    category: 'Boss / 老板', relationType: 'human', position: [-7, 2.2, 4],
  },
  {
    slug: 'colleague', id: '0xC011EA6E', name: 'Colleague / 同事',
    epitaph: 'Shared work becomes shared memory.',
    category: 'Colleague / 同事', relationType: 'human', position: [3, 4, -4],
  },
  {
    slug: 'crush', id: '0xC2A50001', name: 'Crush / 暗恋',
    epitaph: 'Unsent words still occupy space.',
    category: 'Crush / 暗恋', relationType: 'human', position: [-5, 9, -10],
  },
  {
    slug: 'digital-life', id: '0xD1617A1E', name: 'Digital Life / 数字人生',
    epitaph: 'Your traces know the shape of your days.',
    category: 'Digital Life / 数字人生', relationType: 'self', position: [7, 2.4, 8],
  },
  {
    slug: 'ex', id: '0xE1000001', name: 'Ex / 前任',
    epitaph: 'What ended can still be understood.',
    category: 'Ex / 前任', relationType: 'human', position: [-16, 6.4, -8],
  },
  {
    slug: 'nopua', id: '0xA0A0A001', name: 'NoPUA / 反PUA',
    epitaph: 'Clarity moves without fear.',
    category: 'NoPUA / 反PUA', relationType: 'ai', position: [10, 9.6, -12],
  },
  {
    slug: 'parents', id: '0xFA2E1701', name: 'Parents / 父母',
    epitaph: 'The first voices remain in us.',
    category: 'Parents / 父母', relationType: 'human', position: [-4, 3.2, -8],
  },
  {
    slug: 'reunion', id: '0x2E001001', name: 'Reunion / 重逢',
    epitaph: 'Memory makes another meeting possible.',
    category: 'Reunion / 重逢', relationType: 'human', position: [6, 5.4, 3],
  },
  {
    slug: 'senpai', id: '0x5E0FA101', name: 'Senpai / 前辈',
    epitaph: 'Experience returns as guidance.',
    category: 'Senpai / 前辈', relationType: 'human', position: [-10, 8.2, -4],
  },
  {
    slug: 'supervisor', id: '0x5A9E2001', name: 'Supervisor / 导师',
    epitaph: 'Questions outlive their laboratories.',
    category: 'Supervisor / 导师', relationType: 'human', position: [12, 4.8, 6],
  },
  {
    slug: 'yourself', id: '0x5E1F0001', name: 'Yourself / 自我',
    epitaph: 'The observer is also part of the archive.',
    category: 'Yourself / 自己', relationType: 'self', position: [2, 7.6, -14],
  },
] as const

export const DEFAULT_ROLE_BY_SLUG = new Map(DEFAULT_ROLES.map((role) => [role.slug, role]))
