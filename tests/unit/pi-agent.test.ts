import { describe, expect, test } from 'bun:test'
import { fauxAssistantMessage, fauxProvider, fauxToolCall } from '@earendil-works/pi-ai'
import type { Grave } from '../../src/shared/contracts'
import { RoleAgent, resolvePiRuntimeConfig, type GhostTool } from '../../src/server/agent/loop'

const grave: Grave = {
  id: '0xDEADBEEF', name: 'Satoshi', epitaph: 'Genesis remains', date: '2009-01-03', position: [0, 5, 0],
}

describe('Pi Role Agent', () => {
  test('detects the existing MiniMax Anthropic-compatible environment', () => {
    const config = resolvePiRuntimeConfig({
      ANTHROPIC_BASE_URL: 'https://api.minimaxi.com/anthropic',
      ANTHROPIC_API_KEY: 'configured-secret',
    })
    expect(config).toEqual({
      providerId: 'minimax-cn',
      modelId: 'MiniMax-M2.7',
      apiKey: 'configured-secret',
    })
  })

  test('prefers explicit Pi MiniMax configuration over compatibility variables', () => {
    const config = resolvePiRuntimeConfig({
      PI_PROVIDER: 'minimax',
      PI_MODEL: 'MiniMax-M3',
      PI_API_KEY: 'pi-secret',
      ANTHROPIC_BASE_URL: 'https://api.minimaxi.com/anthropic',
      ANTHROPIC_API_KEY: 'compatibility-secret',
    })
    expect(config).toEqual({
      providerId: 'minimax',
      modelId: 'MiniMax-M3',
      apiKey: 'pi-secret',
    })
  })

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
    const agent = new RoleAgent(
      [tool],
      context as never,
      { model: faux.getModel(), stream: faux.provider.streamSimple.bind(faux.provider) },
    )

    await expect(agent.chat(grave, 'session-1', 'Remember?')).resolves.toBe('The signal remembers.')
    expect(calls).toEqual([{ value: 'ashes' }])
    expect(saved).toEqual([[grave.id, 'session-1', 'Remember?', 'The signal remembers.']])
    expect(faux.state.callCount).toBe(2)
  })

  test('forwards native Pi text deltas before persisting the final exchange', async () => {
    const faux = fauxProvider()
    faux.setResponses([fauxAssistantMessage('Role output arrives incrementally.')])
    const deltas: string[] = []
    const saved: unknown[] = []
    const context = {
      async buildMessages() { return [{ role: 'system' as const, content: 'Role.' }, { role: 'user' as const, content: 'Speak.' }] },
      async saveExchange(...args: unknown[]) { saved.push(args) },
    }
    const agent = new RoleAgent([], context as never, {
      model: faux.getModel(), stream: faux.provider.streamSimple.bind(faux.provider),
    })

    const reply = await agent.streamChat(grave, 'session-stream', 'Speak.', (delta) => deltas.push(delta))
    expect(deltas.length).toBeGreaterThan(0)
    expect(deltas.join('')).toBe(reply)
    expect(saved).toEqual([[grave.id, 'session-stream', 'Speak.', reply]])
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
    const agent = new RoleAgent([{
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
    const agent = new RoleAgent([], context as never, {
      model: faux.getModel(), stream: faux.provider.streamSimple.bind(faux.provider),
    })

    await expect(agent.chat(grave, 'session-3', 'Hello.')).rejects.toThrow('provider unavailable')
    expect(saved).toBe(false)
  })
})
