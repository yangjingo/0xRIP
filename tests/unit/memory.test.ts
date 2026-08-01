import { describe, expect, test } from 'bun:test'
import { addMemory, promoteSession, readGraveShortTerm } from '../../src/server/services/memory'

describe('filesystem memory compatibility', () => {
  test('stores, reads, and promotes the existing session markdown format', async () => {
    const graveId = `0xTEST${crypto.randomUUID().slice(0, 8)}`
    const sessionId = crypto.randomUUID().replaceAll('-', '')
    const content = 'Visitor: Do you remember?\nGhost: Only the shape of light.'

    const memoryId = await addMemory(graveId, sessionId, content)
    expect(await readGraveShortTerm(graveId)).toContain(`[session ${sessionId}]\n${content}`)
    expect(await promoteSession(graveId, sessionId)).toEqual([{ id: memoryId, content }])
    expect(await readGraveShortTerm(graveId)).toBe('')
  })
})
