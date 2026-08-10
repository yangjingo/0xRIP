import { describe, expect, test } from 'bun:test'
import type { Grave } from '../../src/shared/contracts'
import {
  agentHandle,
  buildAgentExchangePrompt,
  resolveAgentSelector,
} from '../../src/client/features/summon/collaboration'

const primary: Grave = {
  id: '0xDEADBEEF', name: 'Satoshi', epitaph: 'Genesis', date: '2009-01-03',
  skillType: 'immortal', position: [0, 5, 0], photos: [],
}
const peer: Grave = {
  id: '0xB0550001', name: 'Boss / 老板', epitaph: 'Authority', date: '2026-08-01',
  skillType: 'boss', position: [-7, 2.2, 4], photos: [],
}

describe('bounded Agent exchange', () => {
  test('resolves stable handles, ids, and unambiguous names', () => {
    expect(agentHandle(peer)).toBe('@boss')
    expect(resolveAgentSelector([primary, peer], '@boss')).toBe(peer)
    expect(resolveAgentSelector([primary, peer], '0xB0550001')).toBe(peer)
    expect(resolveAgentSelector([primary, peer], '老板')).toBe(peer)
    expect(resolveAgentSelector([primary, peer], 'missing')).toBeNull()
  })

  test('keeps dialogue and collaboration prompts role-scoped and bounded', () => {
    const opening = buildAgentExchangePrompt('talk', 'open', primary, peer, 'memory and trust')
    expect(opening).toContain('Conversation topic: memory and trust')
    expect(opening).toContain('Address the other Agent directly')
    expect(opening).toContain('under 180 words')

    const synthesis = buildAgentExchangePrompt(
      'collab', 'synthesize', primary, peer, 'ship a prototype', 'Boss: identify risks',
    )
    expect(synthesis).toContain('Shared task: ship a prototype')
    expect(synthesis).toContain('Boss: identify risks')
    expect(synthesis).toContain('next concrete action')
  })
})
