import type { Grave } from '../../../shared/contracts'
import { COMMANDS } from '../../../shared/commands'

export interface TerminalSuggestion {
  cmd: string
  desc: string
  usage: string
}

export function findSuggestions(value: string, graves: Grave[]): TerminalSuggestion[] {
  if (!value.startsWith('/')) return []
  const prefix = value.toLowerCase()
  if (!prefix.includes(' ')) return COMMANDS.filter(({ cmd }) => cmd.startsWith(prefix))

  const [command] = prefix.split(' ')
  if (!['/summon', '/dream', '/dreams'].includes(command)) return []
  const idPart = value.slice(`${command} `.length).toLowerCase()
  return graves
    .filter((grave) => !idPart
      || grave.id.toLowerCase().includes(idPart)
      || grave.name.toLowerCase().includes(idPart))
    .map((grave) => ({ cmd: grave.id, desc: grave.name, usage: `${command} ${grave.id}` }))
}

export function completeSuggestion(suggestion: TerminalSuggestion): string {
  return `${suggestion.usage.includes('<') ? suggestion.cmd : suggestion.usage} `
}

export function moveSuggestion(current: number, key: 'up' | 'down', count: number): number {
  if (count === 0) return 0
  return key === 'down' ? Math.min(current + 1, count - 1) : Math.max(current - 1, 0)
}
