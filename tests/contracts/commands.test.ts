import { describe, expect, test } from 'bun:test'
import { COMMANDS, HELP_LINES, isCommandName, parseCommand } from '../../src/shared/commands'
import {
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
      '/bury', '/summon', '/dream', '/dreams', '/list', '/help', '/clear', '/quit',
    ])
  })

  test('normalizes command names while preserving arguments', () => {
    expect(parseCommand('  /SuMmOn 0xDEADBEEF hello ')).toEqual({
      command: '/summon', args: ['0xDEADBEEF', 'hello'],
    })
    expect(isCommandName('/dream')).toBe(true)
    expect(isCommandName('/unknown')).toBe(false)
  })

  test('help is generated from the same inventory', () => {
    expect(HELP_LINES).toHaveLength(COMMANDS.length + 1)
    for (const command of COMMANDS) expect(HELP_LINES.join('\n')).toContain(command.usage)
  })

  test('dispatches every public command and rejects unknown verbs', () => {
    for (const { cmd } of COMMANDS) {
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
    expect(classifySubmission('chat', 'hello', false)).toEqual({ type: 'missing-grave' })
  })

  test('/quit closes only the channel and stops summon audio', () => {
    expect(commandTransition('/quit')).toEqual({ mode: 'cmd', stage: 'leave', stopRequiem: true })
  })

  test('filters, navigates, and completes command and grave suggestions', () => {
    expect(findSuggestions('/dr', [satoshi]).map(({ cmd }) => cmd)).toEqual(['/dream', '/dreams'])
    const grave = findSuggestions('/summon sat', [satoshi])[0]
    expect(grave).toEqual({ cmd: '0xDEADBEEF', desc: 'Satoshi', usage: '/summon 0xDEADBEEF' })
    expect(completeSuggestion(grave)).toBe('/summon 0xDEADBEEF ')
    expect(moveSuggestion(0, 'down', 2)).toBe(1)
    expect(moveSuggestion(1, 'down', 2)).toBe(1)
    expect(moveSuggestion(1, 'up', 2)).toBe(0)
  })
})
