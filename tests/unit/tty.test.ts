import { describe, expect, test } from 'bun:test'
import { createTtyBuffer, reduceTtyBuffer, type TtyAction } from '../../src/client/features/terminal/tty'

function apply(actions: TtyAction[]) {
  return actions.reduce(reduceTtyBuffer, createTtyBuffer())
}

describe('TTY canonical line discipline', () => {
  test('inserts and deletes at the active cursor instead of only at line end', () => {
    const state = apply([
      { type: 'insert', text: 'helo' },
      { type: 'move', direction: -1 },
      { type: 'insert', text: 'l' },
      { type: 'home' },
      { type: 'delete' },
    ])
    expect(state.value).toBe('ello')
    expect(state.cursor).toBe(0)
  })

  test('supports readline word movement, kill, and yank behavior', () => {
    const state = apply([
      { type: 'insert', text: 'alpha beta gamma' },
      { type: 'move', direction: -1, word: true },
      { type: 'kill-after' },
      { type: 'home' },
      { type: 'yank' },
    ])
    expect(state.value).toBe('gammaalpha beta ')
    expect(state.killBuffer).toBe('gamma')
  })

  test('commits unique commands and traverses history with a recoverable draft', () => {
    const state = apply([
      { type: 'insert', text: '/help' },
      { type: 'commit' },
      { type: 'insert', text: '/list' },
      { type: 'commit' },
      { type: 'insert', text: 'draft' },
      { type: 'history', direction: -1 },
      { type: 'history', direction: -1 },
      { type: 'history', direction: 1 },
      { type: 'history', direction: 1 },
    ])
    expect(state.history).toEqual(['/help', '/list'])
    expect(state.value).toBe('draft')
    expect(state.historyIndex).toBeNull()
  })

  test('reverse-searches older history from the current query', () => {
    const state = apply([
      { type: 'insert', text: '/help' }, { type: 'commit' },
      { type: 'insert', text: '/list' }, { type: 'commit' },
      { type: 'insert', text: 'hel' },
      { type: 'history-search' },
    ])
    expect(state.value).toBe('/help')
  })
})
