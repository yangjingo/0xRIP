import { describe, expect, test } from 'bun:test'
import { fauxAssistantMessage, fauxProvider, fauxToolCall } from '@earendil-works/pi-ai'
import type { Grave } from '../../src/shared/contracts'
import { GhostAgent, type GhostTool } from '../../src/server/agent/loop'

const grave: Grave = {
  id: '0xDEADBEEF', name: 'Satoshi', epitaph: 'Genesis remains', date: '2009-01-03', position: [0, 5, 0],
}

describe('Pi ghost agent', () => {
  test('executes a Pi tool turn and persists the final exchange', async () => {
    const faux = fauxProvider()
    faux.setResponses([
      fauxAssistantMessage(fauxToolCall('echo_memory', { value: 'ashes' }), { stopReason: 'toolUse' }),
      fauxAssistantMessage('The signal remembers.'),
    ])
    const calls: unknown[] = []
    const tool: GhostTool = {
      name: 'echo_memory', description: 'Echo a memory',
      input_schema: { type: 'object', properties: { value: { type: 'string' } }, required: ['value'] },
      async handler(input) { calls.push(input); return String(input.value) },
    }
    const saved: unknown[] = []
    const context = {
      async buildMessages() { return [{ role: 'system' as const, content: 'You are a quiet ghost.' }, { role: 'user' as const, content: 'Remember?' }] },
      async saveExchange(...args: unknown[]) { saved.push(args) },
    }
    const agent = new GhostAgent(
      [tool],
      context as never,
      { model: faux.getModel(), stream: faux.provider.streamSimple.bind(faux.provider) },
    )

    await expect(agent.chat(grave, 'session-1', 'Remember?')).resolves.toBe('The signal remembers.')
    expect(calls).toEqual([{ value: 'ashes' }])
    expect(saved).toEqual([[grave.id, 'session-1', 'Remember?', 'The signal remembers.']])
    expect(faux.state.callCount).toBe(2)
  })

  test('stops a runaway tool loop after five turns', async () => {
    const faux = fauxProvider()
    faux.setResponses(Array.from({ length: 5 }, (_, index) =>
      fauxAssistantMessage(fauxToolCall('echo_memory', { value: String(index) }), { stopReason: 'toolUse' }),
    ))
    let executions = 0
    const context = {
      async buildMessages() { return [{ role: 'system' as const, content: 'Ghost.' }, { role: 'user' as const, content: 'Loop.' }] },
      async saveExchange() {},
    }
    const agent = new GhostAgent([{
      name: 'echo_memory', description: 'Echo',
      input_schema: { type: 'object', properties: { value: { type: 'string' } }, required: ['value'] },
      async handler() { executions += 1; return 'continue' },
    }], context as never, { model: faux.getModel(), stream: faux.provider.streamSimple.bind(faux.provider) })

    await expect(agent.chat(grave, 'session-2', 'Loop.')).resolves.toBe('...the signal fades into static.')
    expect(faux.state.callCount).toBe(5)
    expect(executions).toBe(5)
  })

  test('surfaces Pi provider errors without persisting a false reply', async () => {
    const faux = fauxProvider()
    faux.setResponses([fauxAssistantMessage('', { stopReason: 'error', errorMessage: 'provider unavailable' })])
    let saved = false
    const context = {
      async buildMessages() { return [{ role: 'system' as const, content: 'Ghost.' }, { role: 'user' as const, content: 'Hello.' }] },
      async saveExchange() { saved = true },
    }
    const agent = new GhostAgent([], context as never, {
      model: faux.getModel(), stream: faux.provider.streamSimple.bind(faux.provider),
    })

    await expect(agent.chat(grave, 'session-3', 'Hello.')).rejects.toThrow('provider unavailable')
    expect(saved).toBe(false)
  })
})
