import { describe, expect, test } from 'bun:test'
import { createMemoryTools } from '../../src/server/agent/tools'

describe('evolving agent memory', () => {
  test('scopes revisions to one agent identity and reports the new version', async () => {
    const calls: unknown[] = []
    const [tool] = createMemoryTools('0xAGENT', async (graveId, revision) => {
      calls.push({ graveId, revision })
      return { key: 'visitor-name', version: 3, confidence: 0.9 }
    })

    const result = await tool.handler({
      key: 'visitor-name',
      content: 'The visitor prefers Jing.',
      confidence: 0.9,
    })

    expect(calls).toEqual([{
      graveId: '0xAGENT',
      revision: { key: 'visitor-name', content: 'The visitor prefers Jing.', confidence: 0.9 },
    }])
    expect(result).toBe('Memory visitor-name evolved to v3 (confidence 0.90).')
  })
})
