export const TERMINAL_STREAM_FRAME_MS = 32
export const MAX_TERMINAL_LINES = 400

export function boundTerminalLines<T>(lines: T[]) {
  return lines.length > MAX_TERMINAL_LINES ? lines.slice(-MAX_TERMINAL_LINES) : lines
}

export interface StreamScheduler {
  schedule(callback: () => void, delay: number): unknown
  cancel(handle: unknown): void
}

const browserScheduler: StreamScheduler = {
  schedule: (callback, delay) => globalThis.setTimeout(callback, delay),
  cancel: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
}

export function createTerminalStreamBuffer(
  render: (text: string) => void,
  frameMs = TERMINAL_STREAM_FRAME_MS,
  scheduler: StreamScheduler = browserScheduler,
) {
  let text = ''
  let rendered = ''
  let pending: unknown

  const paint = () => {
    pending = undefined
    if (text === rendered) return
    rendered = text
    render(text)
  }

  return {
    push(delta: string) {
      if (!delta) return
      text += delta
      if (pending === undefined) pending = scheduler.schedule(paint, frameMs)
    },
    flush() {
      if (pending !== undefined) scheduler.cancel(pending)
      pending = undefined
      paint()
      return text
    },
    cancel() {
      if (pending !== undefined) scheduler.cancel(pending)
      pending = undefined
    },
  }
}

export function terminalAnimationInterval(panelOpen: boolean, busy: boolean, speaking: boolean) {
  if (!panelOpen) return null
  if (busy || speaking) return 0.125
  return 0.5
}
