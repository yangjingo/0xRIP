import type { Grave } from '../../../shared/contracts'
import { isCommandName, parseCommand, type CommandName } from '../../../shared/commands'

export type TerminalMode = 'cmd' | 'bury' | 'chat'
export type RitualStage = 'arrive' | 'bury' | 'summon' | 'dream' | 'leave'
export type TerminalLineType = 'output' | 'input' | 'ghost' | 'error' | 'system'
export interface TerminalLine { text: string; type: TerminalLineType }

export const INITIAL_LINES: TerminalLine[] = [
  { text: '0xRIP — type / for commands.', type: 'system' },
]

export const LINE_PREFIX: Record<TerminalLineType, string> = {
  system: '·',
  input: '▸',
  output: ' ',
  ghost: '◇',
  error: '✕',
}

export type CommandPlan =
  | { type: 'known'; command: CommandName; args: string[]; raw: string }
  | { type: 'unknown'; command: string; raw: string }

/** Parse once at the terminal boundary; feature controllers receive an explicit plan. */
export function planCommand(raw: string): CommandPlan {
  const parsed = parseCommand(raw)
  return isCommandName(parsed.command)
    ? { type: 'known', command: parsed.command, args: parsed.args, raw }
    : { type: 'unknown', command: parsed.command, raw }
}

export type SubmissionIntent =
  | { type: 'ignore' }
  | { type: 'command'; raw: string }
  | { type: 'burial'; response: string }
  | { type: 'chat'; message: string }
  | { type: 'missing-grave' }
  | { type: 'not-command' }

/** The ritual mode owns what an input means; only /quit escapes an open channel. */
export function classifySubmission(
  mode: TerminalMode,
  raw: string,
  hasSelectedGrave: boolean,
): SubmissionIntent {
  const text = raw.trim()
  if (mode !== 'bury' && !text) return { type: 'ignore' }
  if (mode === 'bury') return { type: 'burial', response: text }
  if (mode === 'chat') {
    if (text === '/quit') return { type: 'command', raw: text }
    return hasSelectedGrave ? { type: 'chat', message: text } : { type: 'missing-grave' }
  }
  return text.startsWith('/') ? { type: 'command', raw: text } : { type: 'not-command' }
}

export interface RitualTransition {
  mode?: TerminalMode
  stage?: RitualStage
  stopRequiem?: boolean
}

/** Declarative command state changes keep lifecycle behavior independently testable. */
export function commandTransition(command: CommandName): RitualTransition {
  switch (command) {
    case '/bury': return { mode: 'bury', stage: 'bury' }
    case '/summon': return { stage: 'summon' }
    case '/dream':
    case '/dreams': return { stage: 'dream' }
    case '/quit': return { mode: 'cmd', stage: 'leave', stopRequiem: true }
    default: return {}
  }
}

export function graveListLines(graves: Grave[]): TerminalLine[] {
  if (!graves.length) return [{ text: 'The graveyard is empty.', type: 'system' }]
  return graves.map((grave) => {
    const extras = [
      grave.requiemUrl && '[requiem]',
      grave.memorialImageUrl && '[portrait]',
      grave.voiceId && '[voice]',
    ].filter(Boolean).join(' ')
    return {
      text: `  ${grave.id}  ${grave.name}  "${grave.epitaph}"${extras ? `  ${extras}` : ''}`,
      type: 'output',
    }
  })
}

export function terminalChrome(mode: TerminalMode, grave: Grave | null, buryStep: number, totalSteps: number) {
  return {
    prompt: mode === 'chat' ? (grave ? `${grave.id}>` : 'chat>') : mode === 'bury' ? 'bury>' : '>',
    header: mode === 'chat' && grave
      ? `CHANNEL: ${grave.name}`
      : mode === 'bury'
        ? `BURIAL RITUAL — step ${buryStep + 1}/${totalSteps}`
        : '0xRIP TERMINAL',
    hint: mode === 'chat'
      ? 'Type your message. /quit to close'
      : mode === 'bury'
        ? `${totalSteps - buryStep} steps remaining`
        : '/ for commands · ↑↓ to navigate · ↵ to select',
  }
}
