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
  if (!['/talk', '/collab'].includes(command)) return []
  const idPart = value.slice(`${command} `.length).toLowerCase()
  if (idPart.includes(' ')) return []
  return graves
    .filter((grave) => !idPart
      || grave.id.toLowerCase().includes(idPart)
      || grave.name.toLowerCase().includes(idPart.replace(/^@/, ''))
      || grave.skillType?.toLowerCase().includes(idPart.replace(/^@/, '')))
    .map((grave) => {
      const handle = `@${grave.skillType ?? grave.id.toLowerCase()}`
      return { cmd: handle, desc: grave.name, usage: `${command} ${handle}` }
    })
}

export function completeSuggestion(suggestion: TerminalSuggestion): string {
  return `${suggestion.usage.includes('<') ? suggestion.cmd : suggestion.usage} `
}

export function moveSuggestion(current: number, key: 'up' | 'down', count: number): number {
  if (count === 0) return 0
  return key === 'down' ? Math.min(current + 1, count - 1) : Math.max(current - 1, 0)
}
