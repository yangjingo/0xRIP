export const COMMANDS = [
  { cmd: '/bury', desc: 'Begin burial ritual', usage: '/bury' },
  { cmd: '/summon', desc: 'Open channel to a grave', usage: '/summon <id>' },
  { cmd: '/dream', desc: 'Generate a dream video', usage: '/dream <id>' },
  { cmd: '/dreams', desc: 'List past dreams', usage: '/dreams <id>' },
  { cmd: '/list', desc: 'List all graves', usage: '/list' },
  { cmd: '/help', desc: 'Show all commands', usage: '/help' },
  { cmd: '/clear', desc: 'Clear terminal', usage: '/clear' },
  { cmd: '/quit', desc: 'Close summon channel', usage: '/quit' },
] as const

export type CommandName = typeof COMMANDS[number]['cmd']

export const HELP_LINES = [
  'COMMANDS:',
  ...COMMANDS.map(({ usage, desc }) => `  ${usage.padEnd(15)} ${desc}`),
]

export function parseCommand(raw: string): { command: string; args: string[] } {
  const [command = '', ...args] = raw.trim().split(/\s+/)
  return { command: command.toLowerCase(), args }
}

export function isCommandName(value: string): value is CommandName {
  return COMMANDS.some(({ cmd }) => cmd === value)
}
