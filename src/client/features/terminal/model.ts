import type { Grave } from '../../../shared/contracts'
import { isCommandName, parseCommand, type CommandName } from '../../../shared/commands'

export type TerminalMode = 'cmd' | 'bury' | 'chat'
export type RitualStage = 'arrive' | 'bury' | 'summon' | 'dream' | 'leave'
export type TerminalSize = 'docked' | 'expanded' | 'fullscreen'
export type TerminalLineType = 'output' | 'input' | 'ghost' | 'error' | 'system'
export interface TerminalLine { text: string; type: TerminalLineType }

export const INITIAL_LINES: TerminalLine[] = [
  { text: 'Click an Agent to open a channel. Type / for system commands.', type: 'system' },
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

/** The ritual mode owns what an input means; slash input always stays operational. */
export function classifySubmission(
  mode: TerminalMode,
  raw: string,
  hasSelectedGrave: boolean,
): SubmissionIntent {
  const text = raw.trim()
  if (mode !== 'bury' && !text) return { type: 'ignore' }
  if (mode === 'bury') return { type: 'burial', response: text }
  if (mode === 'chat') {
    if (text.startsWith('/')) return { type: 'command', raw: text }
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

export function agentRosterLines(graves: Grave[]): TerminalLine[] {
  if (!graves.length) return [{ text: 'No Agents are present in this region.', type: 'system' }]
  return [
    { text: 'AGENT HANDLES // click one to establish the primary link', type: 'system' },
    ...graves.map((grave) => ({
      text: `  @${grave.skillType ?? grave.id.toLowerCase()}  ${grave.name}  [${grave.id}]`,
      type: 'output' as const,
    })),
  ]
}

export function terminalChrome(mode: TerminalMode, grave: Grave | null, buryStep: number, totalSteps: number) {
  return {
    prompt: mode === 'chat'
      ? (grave ? `visitor@${grave.id.toLowerCase()}:~$` : 'visitor@agent:~$')
      : mode === 'bury' ? 'system@burial:~$' : 'system@0xrip:~$',
    header: mode === 'chat' && grave
      ? `0xRIP://AGENT/${grave.name.toUpperCase()}`
      : mode === 'bury'
        ? `0xRIP://BURIAL/STEP-${buryStep + 1}-OF-${totalSteps}`
        : '0xRIP://SYSTEM/CONSOLE',
    hint: mode === 'chat'
      ? '[ TTY:CANON | LINK:LIVE ]  ^C interrupt  ^D logout'
      : mode === 'bury'
        ? `[ TTY:CANON | WRITE ]  ${totalSteps - buryStep} steps remain`
        : '[ TTY:CANON | LOCAL ]  ^R history  ^L clear',
  }
}
