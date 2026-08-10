export const COMMANDS = [
  { cmd: '/help', section: 'TERMINAL', desc: 'Command map', usage: '/help' },
  { cmd: '/agents', section: 'AGENT EXCHANGE', desc: 'Agent handles', usage: '/agents' },
  { cmd: '/talk', section: 'AGENT EXCHANGE', desc: 'Peer dialogue', usage: '/talk @agent <topic>' },
  { cmd: '/collab', section: 'AGENT EXCHANGE', desc: 'Joint synthesis', usage: '/collab @agent <task>' },
  { cmd: '/bury', section: 'WORLD', desc: 'Create durable Agent', usage: '/bury' },
  { cmd: '/list', section: 'WORLD', desc: 'Durable identities', usage: '/list' },
  { cmd: '/clear', section: 'TERMINAL', desc: 'Clear output', usage: '/clear' },
  { cmd: '/quit', section: 'TERMINAL', desc: 'Close channel', usage: '/quit' },
] as const

export const LEGACY_COMMANDS = [
  { cmd: '/dream', desc: 'Legacy dream generation compatibility', usage: '/dream <id>' },
  { cmd: '/dreams', desc: 'Legacy dream listing compatibility', usage: '/dreams <id>' },
] as const

const ALL_COMMANDS = [...COMMANDS, ...LEGACY_COMMANDS] as const

export type CommandName = typeof ALL_COMMANDS[number]['cmd']

export const HELP_LINES = [
  'COMMAND MAP // click a primary Agent before /talk or /collab',
  ...(['AGENT EXCHANGE', 'WORLD', 'TERMINAL'] as const).flatMap((section) => [
    `[ ${section} ]`,
    ...COMMANDS.filter((command) => command.section === section)
      .map(({ usage, desc }) => `  ${usage}  //  ${desc}`),
  ]),
]

export function parseCommand(raw: string): { command: string; args: string[] } {
  const [command = '', ...args] = raw.trim().split(/\s+/)
  return { command: command.toLowerCase(), args }
}

export function isCommandName(value: string): value is CommandName {
  return ALL_COMMANDS.some(({ cmd }) => cmd === value)
}
