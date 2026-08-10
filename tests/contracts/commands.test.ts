import { describe, expect, test } from 'bun:test'
import { COMMANDS, HELP_LINES, LEGACY_COMMANDS, isCommandName, parseCommand } from '../../src/shared/commands'
import {
  agentRosterLines,
  classifySubmission,
  commandTransition,
  planCommand,
} from '../../src/client/features/terminal/model'
import {
  completeSuggestion,
  findSuggestions,
  moveSuggestion,
} from '../../src/client/features/terminal/suggestions'
import type { Grave } from '../../src/shared/contracts'

const satoshi: Grave = {
  id: '0xDEADBEEF', name: 'Satoshi', epitaph: 'The genesis block remains eternal.',
  date: '2009-01-03', position: [0, 5, 0], videoStatus: 'none', photos: [],
}

describe('terminal command contract', () => {
  test('preserves the complete public command inventory', () => {
    expect(COMMANDS.map(({ cmd }) => cmd)).toEqual([
      '/help', '/agents', '/talk', '/collab', '/bury', '/list', '/clear', '/quit',
    ])
    expect(LEGACY_COMMANDS.map(({ cmd }) => cmd)).toEqual(['/dream', '/dreams'])
  })

  test('normalizes command names while preserving arguments', () => {
    expect(parseCommand('  /BuRy  Satoshi ')).toEqual({
      command: '/bury', args: ['Satoshi'],
    })
    expect(isCommandName('/dream')).toBe(true)
    expect(isCommandName('/unknown')).toBe(false)
  })

  test('help is generated from the same inventory', () => {
    expect(HELP_LINES[0]).toContain('click a primary Agent')
    expect(HELP_LINES).toContain('[ AGENT EXCHANGE ]')
    expect(HELP_LINES).toContain('[ WORLD ]')
    expect(HELP_LINES).toContain('[ TERMINAL ]')
    for (const command of COMMANDS) expect(HELP_LINES.join('\n')).toContain(command.usage)
  })

  test('dispatches every public command and rejects unknown verbs', () => {
    for (const { cmd } of COMMANDS) {
      expect(planCommand(`${cmd} argument`)).toMatchObject({ type: 'known', command: cmd })
    }
    for (const { cmd } of LEGACY_COMMANDS) {
      expect(planCommand(`${cmd} argument`)).toMatchObject({ type: 'known', command: cmd })
    }
    expect(planCommand('/resurrect')).toEqual({
      type: 'unknown', command: '/resurrect', raw: '/resurrect',
    })
  })

  test('assigns input meaning by ritual mode', () => {
    expect(classifySubmission('cmd', 'hello', false)).toEqual({ type: 'not-command' })
    expect(classifySubmission('bury', '/quit', true)).toEqual({ type: 'burial', response: '/quit' })
    expect(classifySubmission('chat', 'hello', true)).toEqual({ type: 'chat', message: 'hello' })
    expect(classifySubmission('chat', '/quit', true)).toEqual({ type: 'command', raw: '/quit' })
    expect(classifySubmission('chat', '/collab @boss plan it', true)).toEqual({
      type: 'command', raw: '/collab @boss plan it',
    })
    expect(classifySubmission('chat', 'hello', false)).toEqual({ type: 'missing-grave' })
  })

  test('/quit closes only the channel and stops summon audio', () => {
    expect(commandTransition('/quit')).toEqual({ mode: 'cmd', stage: 'leave', stopRequiem: true })
  })

  test('filters, navigates, and completes command and grave suggestions', () => {
    expect(findSuggestions('/dr', [satoshi])).toEqual([])
    expect(findSuggestions('/co', [satoshi]).map(({ cmd }) => cmd)).toEqual(['/collab'])
    const grave = findSuggestions('/talk sat', [satoshi])[0]
    expect(grave).toEqual({ cmd: '@0xdeadbeef', desc: 'Satoshi', usage: '/talk @0xdeadbeef' })
    expect(completeSuggestion(grave)).toBe('/talk @0xdeadbeef ')
    expect(moveSuggestion(0, 'down', 2)).toBe(1)
    expect(moveSuggestion(1, 'down', 2)).toBe(1)
    expect(moveSuggestion(1, 'up', 2)).toBe(0)
  })

  test('shows stable Agent handles separately from the detailed world list', () => {
    const role = { ...satoshi, skillType: 'immortal' }
    expect(agentRosterLines([role]).map(({ text }) => text)).toEqual([
      'AGENT HANDLES // click one to establish the primary link',
      '  @immortal  Satoshi  [0xDEADBEEF]',
    ])
  })
})
