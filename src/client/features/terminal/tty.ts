export interface TtyBuffer {
  value: string
  cursor: number
  history: string[]
  historyIndex: number | null
  draft: string
  killBuffer: string
}

export type TtyAction =
  | { type: 'insert'; text: string }
  | { type: 'replace'; value: string }
  | { type: 'backspace' }
  | { type: 'delete' }
  | { type: 'move'; direction: -1 | 1; word?: boolean }
  | { type: 'home' }
  | { type: 'end' }
  | { type: 'history'; direction: -1 | 1 }
  | { type: 'history-search' }
  | { type: 'kill-before' }
  | { type: 'kill-after' }
  | { type: 'kill-word'; direction: -1 | 1 }
  | { type: 'yank' }
  | { type: 'clear' }
  | { type: 'commit' }

export function createTtyBuffer(): TtyBuffer {
  return {
    value: '',
    cursor: 0,
    history: [],
    historyIndex: null,
    draft: '',
    killBuffer: '',
  }
}

function clampCursor(value: string, cursor: number) {
  return Math.max(0, Math.min(value.length, cursor))
}

function previousWord(value: string, cursor: number) {
  let next = cursor
  while (next > 0 && /\s/.test(value[next - 1] ?? '')) next -= 1
  while (next > 0 && !/\s/.test(value[next - 1] ?? '')) next -= 1
  return next
}

function nextWord(value: string, cursor: number) {
  let next = cursor
  while (next < value.length && !/\s/.test(value[next] ?? '')) next += 1
  while (next < value.length && /\s/.test(value[next] ?? '')) next += 1
  return next
}

function withValue(state: TtyBuffer, value: string, cursor: number): TtyBuffer {
  return {
    ...state,
    value,
    cursor: clampCursor(value, cursor),
    historyIndex: null,
    draft: value,
  }
}

export function reduceTtyBuffer(state: TtyBuffer, action: TtyAction): TtyBuffer {
  const cursor = clampCursor(state.value, state.cursor)
  switch (action.type) {
    case 'insert': {
      if (!action.text) return state
      const value = state.value.slice(0, cursor) + action.text + state.value.slice(cursor)
      return withValue(state, value, cursor + action.text.length)
    }
    case 'replace':
      return withValue(state, action.value, action.value.length)
    case 'backspace':
      return cursor === 0
        ? state
        : withValue(state, state.value.slice(0, cursor - 1) + state.value.slice(cursor), cursor - 1)
    case 'delete':
      return cursor === state.value.length
        ? state
        : withValue(state, state.value.slice(0, cursor) + state.value.slice(cursor + 1), cursor)
    case 'move': {
      const next = action.word
        ? action.direction < 0 ? previousWord(state.value, cursor) : nextWord(state.value, cursor)
        : cursor + action.direction
      return { ...state, cursor: clampCursor(state.value, next) }
    }
    case 'home':
      return { ...state, cursor: 0 }
    case 'end':
      return { ...state, cursor: state.value.length }
    case 'history': {
      if (!state.history.length) return state
      if (action.direction < 0) {
        const index = state.historyIndex === null
          ? state.history.length - 1
          : Math.max(0, state.historyIndex - 1)
        const value = state.history[index] ?? ''
        return {
          ...state,
          draft: state.historyIndex === null ? state.value : state.draft,
          historyIndex: index,
          value,
          cursor: value.length,
        }
      }
      if (state.historyIndex === null) return state
      const index = state.historyIndex + 1
      if (index >= state.history.length) {
        return { ...state, historyIndex: null, value: state.draft, cursor: state.draft.length }
      }
      const value = state.history[index] ?? ''
      return { ...state, historyIndex: index, value, cursor: value.length }
    }
    case 'history-search': {
      if (!state.history.length) return state
      const query = state.value.toLowerCase()
      const start = state.historyIndex === null ? state.history.length - 1 : state.historyIndex - 1
      for (let index = start; index >= 0; index -= 1) {
        const value = state.history[index] ?? ''
        if (!query || value.toLowerCase().includes(query)) {
          return { ...state, historyIndex: index, value, cursor: value.length }
        }
      }
      return state
    }
    case 'kill-before': {
      if (cursor === 0) return state
      const killed = state.value.slice(0, cursor)
      return { ...withValue(state, state.value.slice(cursor), 0), killBuffer: killed }
    }
    case 'kill-after': {
      if (cursor === state.value.length) return state
      const killed = state.value.slice(cursor)
      return { ...withValue(state, state.value.slice(0, cursor), cursor), killBuffer: killed }
    }
    case 'kill-word': {
      const boundary = action.direction < 0
        ? previousWord(state.value, cursor)
        : nextWord(state.value, cursor)
      const start = Math.min(cursor, boundary)
      const end = Math.max(cursor, boundary)
      if (start === end) return state
      const killed = state.value.slice(start, end)
      return {
        ...withValue(state, state.value.slice(0, start) + state.value.slice(end), start),
        killBuffer: killed,
      }
    }
    case 'yank':
      return state.killBuffer
        ? reduceTtyBuffer(state, { type: 'insert', text: state.killBuffer })
        : state
    case 'clear':
      return { ...state, value: '', cursor: 0, historyIndex: null, draft: '' }
    case 'commit': {
      const value = state.value.trim()
      const history = value && state.history.at(-1) !== value
        ? [...state.history.slice(-99), value]
        : state.history
      return { ...state, value: '', cursor: 0, history, historyIndex: null, draft: '' }
    }
  }
}
