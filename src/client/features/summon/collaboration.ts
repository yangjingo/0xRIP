import type { Grave } from '../../../shared/contracts'

export type AgentExchangeMode = 'talk' | 'collab'
export type AgentExchangePhase = 'open' | 'respond' | 'synthesize'

function normalized(value: string) {
  return value.trim().replace(/^@/, '').toLowerCase()
}

export function agentHandle(grave: Grave) {
  return `@${grave.skillType ?? grave.id.toLowerCase()}`
}

export function resolveAgentSelector(graves: Grave[], selector: string): Grave | null {
  const query = normalized(selector)
  if (!query) return null
  const exact = graves.find((grave) => [
    grave.id,
    grave.skillType ?? '',
    grave.name,
    grave.name.split('/')[0] ?? '',
  ].some((candidate) => normalized(candidate) === query))
  if (exact) return exact
  const matches = graves.filter((grave) => [grave.id, grave.skillType ?? '', grave.name]
    .some((candidate) => normalized(candidate).includes(query)))
  return matches.length === 1 ? matches[0] ?? null : null
}

export function buildAgentExchangePrompt(
  mode: AgentExchangeMode,
  phase: AgentExchangePhase,
  primary: Grave,
  peer: Grave,
  subject: string,
  transcript = '',
) {
  const shared = [
    `The visitor linked ${primary.name} and invited ${peer.name}.`,
    `${mode === 'collab' ? 'Shared task' : 'Conversation topic'}: ${subject}`,
    'Speak as your own Role identity. Address the other Agent directly, not the visitor.',
    'Do not invent actions, tool results, or private facts. Keep this turn under 180 words.',
  ]
  if (phase === 'open') return [
    ...shared,
    mode === 'collab'
      ? 'Open with a concrete approach, assumptions, and the part you want the other Agent to improve.'
      : 'Open the Agent-to-Agent dialogue with one clear position and one genuine question for the other Agent.',
  ].join('\n')
  if (phase === 'respond') return [
    ...shared,
    `The other Agent said:\n---\n${transcript.slice(-4000)}\n---`,
    mode === 'collab'
      ? 'Add an independent contribution, identify one weakness, and propose a specific improvement.'
      : 'Respond to the substance, add a distinct perspective, and ask or answer one meaningful follow-up.',
  ].join('\n')
  return [
    ...shared,
    `Exchange so far:\n---\n${transcript.slice(-6000)}\n---`,
    mode === 'collab'
      ? 'Synthesize a concise joint result with decisions, remaining disagreement, and the next concrete action.'
      : 'Close this bounded exchange by stating what changed in your view and one unresolved question.',
  ].join('\n')
}
