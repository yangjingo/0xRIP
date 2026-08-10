import { describe, expect, test } from 'bun:test'
import {
  boundTerminalLines,
  createTerminalStreamBuffer,
  MAX_TERMINAL_LINES,
  terminalAnimationInterval,
  type StreamScheduler,
} from '../../src/client/features/terminal/terminal-performance'

describe('TTY performance policy', () => {
  test('coalesces streamed deltas into one bounded UI write and flushes the final text', () => {
    const callbacks = new Map<number, () => void>()
    let nextHandle = 0
    const scheduler: StreamScheduler = {
      schedule(callback) {
        nextHandle += 1
        callbacks.set(nextHandle, callback)
        return nextHandle
      },
      cancel(handle) {
        callbacks.delete(handle as number)
      },
    }
    const renders: string[] = []
    const stream = createTerminalStreamBuffer((text) => renders.push(text), 32, scheduler)

    stream.push('one ')
    stream.push('two ')
    stream.push('three')
    expect(callbacks.size).toBe(1)
    const scheduled = callbacks.entries().next().value
    expect(scheduled).toBeDefined()
    if (!scheduled) throw new Error('expected one scheduled terminal paint')
    callbacks.delete(scheduled[0])
    scheduled[1]()
    expect(renders).toEqual(['one two three'])

    stream.push('!')
    expect(stream.flush()).toBe('one two three!')
    expect(renders).toEqual(['one two three', 'one two three!'])
    expect(callbacks.size).toBe(0)
  })

  test('does not animate a hidden terminal and bounds visible status refreshes', () => {
    expect(terminalAnimationInterval(false, false, false)).toBeNull()
    expect(terminalAnimationInterval(true, false, false)).toBe(0.5)
    expect(terminalAnimationInterval(true, true, false)).toBe(0.125)
    expect(terminalAnimationInterval(true, false, true)).toBe(0.125)
  })

  test('bounds the visible scrollback without touching recent output', () => {
    const lines = Array.from({ length: MAX_TERMINAL_LINES + 25 }, (_, index) => index)
    const bounded = boundTerminalLines(lines)
    expect(bounded).toHaveLength(MAX_TERMINAL_LINES)
    expect(bounded[0]).toBe(25)
    expect(bounded.at(-1)).toBe(MAX_TERMINAL_LINES + 24)
  })
})
