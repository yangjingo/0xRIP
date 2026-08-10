import { useCallback, useEffect, useRef, useState } from 'react'
import { HELP_LINES } from '../../../shared/commands'
import { stopRequiem, playEnter } from '../../hooks/sound'
import { useStore } from '../../store/store'
import { useBurialRitual } from '../burial/use-burial'
import { useDreamRitual } from '../dreams/use-dreams'
import { useSummonRitual } from '../summon/use-summon'
import {
  classifySubmission,
  commandTransition,
  agentRosterLines,
  graveListLines,
  INITIAL_LINES,
  planCommand,
  type TerminalLine,
  type TerminalMode,
  type RitualStage,
  type TerminalSize,
} from './model'
import { resolveAgentSelector } from '../summon/collaboration'
import { completeSuggestion, moveSuggestion } from './suggestions'
import { createTtyBuffer, reduceTtyBuffer, type TtyAction } from './tty'
import { useSuggestions } from './use-suggestions'
import { boundTerminalLines } from './terminal-performance'

export interface TerminalKeyEvent {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
  shiftKey: boolean
  preventDefault(): void
}

export function useTerminalController() {
  const {
    graves, setGraves, selectedGrave, agentLinkRequest,
    sessionId, setSessionId, ritualStage, setRitualStage,
  } = useStore()
  const suggestions = useSuggestions(graves)
  const [lines, setLines] = useState<TerminalLine[]>(INITIAL_LINES)
  const [tty, setTtyState] = useState(createTtyBuffer)
  const ttyRef = useRef(tty)
  const [busy, setBusy] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [mode, setMode] = useState<TerminalMode>('cmd')
  const [scrollOffset, setScrollOffset] = useState(0)
  const [photoRequest, setPhotoRequest] = useState(0)
  const [panelOpen, setPanelOpen] = useState(false)
  const [terminalSize, setTerminalSize] = useState<TerminalSize>('docked')

  const append = useCallback((...next: TerminalLine[]) => {
    setLines((current) => boundTerminalLines([...current, ...next]))
    setScrollOffset(0)
  }, [])
  const replaceLast = useCallback((line: TerminalLine) => {
    setLines((current) => current.length
      ? boundTerminalLines([...current.slice(0, -1), line])
      : [line])
  }, [])
  const finishBurial = useCallback(() => {
    setMode('cmd')
    setPanelOpen(false)
    setRitualStage('arrive')
  }, [setRitualStage])
  const requestPhoto = useCallback(() => setPhotoRequest((request) => request + 1), [])
  const enterDream = useCallback(() => setRitualStage('dream'), [setRitualStage])

  const burial = useBurialRitual({
    graves, setGraves, append, requestPhoto, finish: finishBurial,
  })
  const dreams = useDreamRitual({ append, enterDream })
  const chat = useSummonRitual({
    mode, selectedGrave, sessionId, setSessionId,
    append, replaceLast, setBusy, setSpeaking,
  })

  const editTty = useCallback((action: TtyAction) => {
    const next = reduceTtyBuffer(ttyRef.current, action)
    ttyRef.current = next
    setTtyState(next)
    suggestions.update(next.value)
    if (next.value) setPanelOpen(true)
    return next
  }, [suggestions])

  useEffect(() => {
    if (!selectedGrave || !agentLinkRequest) return
    setSessionId(null)
    setPanelOpen(true)
    setMode('chat')
    setRitualStage('summon')
    append(
      { text: `Agent linked: ${selectedGrave.name} [${selectedGrave.id}]`, type: 'system' },
      { text: `"${selectedGrave.epitaph}"`, type: 'ghost' },
      { text: 'Channel ready. Speak below; /quit closes it.', type: 'system' },
    )
  }, [agentLinkRequest])

  const execute = useCallback(async (raw: string) => {
    const plan = planCommand(raw)
    append({ text: raw, type: 'input' })
    if (plan.type === 'unknown') {
      append({ text: `Unknown: ${plan.command}. /help for commands.`, type: 'error' })
      return
    }

    switch (plan.command) {
      case '/help':
        setTerminalSize('expanded')
        append(...HELP_LINES.map((text) => ({ text, type: 'system' as const })))
        return
      case '/agents':
        setTerminalSize('expanded')
        append(...agentRosterLines(graves))
        return
      case '/list':
        setTerminalSize('expanded')
        append(...graveListLines(graves))
        return
      case '/talk':
      case '/collab': {
        const [selector, ...subjectParts] = plan.args
        const subject = subjectParts.join(' ').trim()
        if (mode !== 'chat' || !panelOpen || !selectedGrave) {
          append({ text: 'Click a primary Agent in the world before starting an exchange.', type: 'error' })
          return
        }
        if (!selector || !subject) {
          append({
            text: `Usage: ${plan.command} @agent <${plan.command === '/collab' ? 'task' : 'topic'}>`,
            type: 'error',
          })
          return
        }
        const peer = resolveAgentSelector(graves, selector)
        if (!peer) {
          append({ text: `Agent not found or ambiguous: ${selector}. Use /agents.`, type: 'error' })
          return
        }
        if (peer.id === selectedGrave.id) {
          append({ text: 'Choose a different Agent as the peer.', type: 'error' })
          return
        }
        await chat.exchange(plan.command === '/collab' ? 'collab' : 'talk', selectedGrave, peer, subject)
        return
      }
      case '/bury':
        setPanelOpen(true)
        setMode(commandTransition('/bury').mode ?? 'bury')
        setRitualStage(commandTransition('/bury').stage ?? 'bury')
        burial.start()
        return
      case '/dream': {
        const [graveId] = plan.args
        if (!graveId) {
          append({ text: 'Usage: /dream <grave_id>', type: 'error' })
          return
        }
        await dreams.create(graveId)
        return
      }
      case '/dreams': {
        const [graveId] = plan.args
        if (!graveId) {
          append({ text: 'Usage: /dreams <grave_id>', type: 'error' })
          return
        }
        await dreams.list(graveId)
        return
      }
      case '/clear':
        setLines([])
        setPanelOpen(false)
        setTerminalSize('docked')
        return
      case '/quit':
        {
        const transition = commandTransition('/quit')
        append({ text: 'Channel closed.', type: 'system' })
        setMode(transition.mode ?? 'cmd')
        setPanelOpen(false)
        setRitualStage(transition.stage ?? 'leave')
        if (transition.stopRequiem) stopRequiem()
        return
        }
    }
  }, [append, burial, chat, dreams, graves, mode, panelOpen, selectedGrave, setRitualStage])

  const submit = useCallback(async () => {
    if (busy) return
    const input = ttyRef.current.value
    const intent = classifySubmission(mode, input, Boolean(selectedGrave))
    editTty({ type: 'commit' })
    suggestions.dismiss()
    if (intent.type === 'ignore') {
      return
    }
    if (intent.type !== 'chat') playEnter()
    if (intent.type === 'command') await execute(intent.raw)
    else if (intent.type === 'burial') await burial.submit(intent.response)
    else if (intent.type === 'chat' && selectedGrave) await chat.send(selectedGrave, intent.message)
    else if (intent.type === 'missing-grave') append({ text: 'No grave selected.', type: 'error' })
    else if (intent.type === 'not-command') append({ text: 'Not a command. Type / for suggestions.', type: 'system' })
  }, [append, burial, busy, chat, editTty, execute, mode, selectedGrave, suggestions])

  const activateRitualTab = useCallback(async (stage: RitualStage) => {
    if (busy || (stage === ritualStage && panelOpen)) return

    if (stage === 'arrive') {
      chat.cancel()
      stopRequiem()
      setMode('cmd')
      setPanelOpen(true)
      setRitualStage('arrive')
      append({ text: 'Memorial overview ready.', type: 'system' })
      return
    }
    if (stage === 'bury') {
      await execute('/bury')
      return
    }
    if (stage === 'summon') {
      setPanelOpen(true)
      setRitualStage('summon')
      if (!selectedGrave) {
        setMode('cmd')
        append({ text: 'Select an Agent in the world to open a channel.', type: 'system' })
        return
      }
      if (mode !== 'chat') append({ text: `Channel restored: ${selectedGrave.name}.`, type: 'system' })
      setMode('chat')
      return
    }
    if (stage === 'dream') {
      setPanelOpen(true)
      setRitualStage('dream')
      if (!selectedGrave) {
        append({ text: 'Select an Agent before opening its dreams.', type: 'error' })
        return
      }
      await execute(`/dreams ${selectedGrave.id}`)
      return
    }
    await execute('/quit')
  }, [append, busy, chat, execute, mode, panelOpen, ritualStage, selectedGrave, setRitualStage])

  const activateTerminalSize = useCallback((size: TerminalSize) => {
    setPanelOpen(true)
    setTerminalSize(size)
  }, [])

  const cycleTerminalSize = useCallback(() => {
    const sizes: TerminalSize[] = ['docked', 'expanded', 'fullscreen']
    const current = Math.max(0, sizes.indexOf(terminalSize))
    activateTerminalSize(sizes[(current + 1) % sizes.length])
  }, [activateTerminalSize, terminalSize])

  const applySuggestion = useCallback(() => {
    const suggestion = suggestions.suggestions[suggestions.selected]
    if (!suggestion) return false
    editTty({ type: 'replace', value: completeSuggestion(suggestion) })
    suggestions.dismiss()
    return true
  }, [editTty, suggestions])

  const onKeyDown = useCallback((event: TerminalKeyEvent) => {
    const control = event.ctrlKey || event.metaKey
    const lower = event.key.toLowerCase()

    if (event.altKey && event.key === 'Enter') {
      event.preventDefault()
      cycleTerminalSize()
      return
    }
    if (event.key === 'Escape' && suggestions.visible) {
      event.preventDefault()
      suggestions.dismiss()
      return
    }
    if (event.key === 'Escape' && terminalSize !== 'docked') {
      event.preventDefault()
      activateTerminalSize(terminalSize === 'fullscreen' ? 'expanded' : 'docked')
      return
    }
    if (event.altKey && /^[1-5]$/.test(event.key)) {
      event.preventDefault()
      void activateRitualTab((['arrive', 'bury', 'summon', 'dream', 'leave'] as RitualStage[])[Number(event.key) - 1])
      return
    }
    if (control && event.key === 'Tab') {
      event.preventDefault()
      const stages: RitualStage[] = ['arrive', 'bury', 'summon', 'dream', 'leave']
      const current = Math.max(0, stages.indexOf(ritualStage))
      const direction = event.shiftKey ? -1 : 1
      void activateRitualTab(stages[(current + direction + stages.length) % stages.length])
      return
    }

    if (control) {
      if (lower === 'c') {
        event.preventDefault()
        chat.cancel()
        const interrupted = ttyRef.current.value
        if (interrupted || busy) append({ text: `${interrupted}^C`, type: 'input' })
        editTty({ type: 'clear' })
        return
      }
      if (lower === 'd') {
        event.preventDefault()
        if (ttyRef.current.value) {
          editTty({ type: 'delete' })
        } else if (mode === 'chat') {
          append({ text: 'logout', type: 'system' })
          setMode('cmd')
          setPanelOpen(false)
          setRitualStage('leave')
          stopRequiem()
        } else {
          setPanelOpen(false)
        }
        return
      }
      const controlAction: Partial<Record<string, TtyAction>> = {
        a: { type: 'home' },
        e: { type: 'end' },
        b: { type: 'move', direction: -1 },
        f: { type: 'move', direction: 1 },
        h: { type: 'backspace' },
        k: { type: 'kill-after' },
        u: { type: 'kill-before' },
        w: { type: 'kill-word', direction: -1 },
        y: { type: 'yank' },
        p: { type: 'history', direction: -1 },
        n: { type: 'history', direction: 1 },
        r: { type: 'history-search' },
      }
      if (lower === 'l') {
        event.preventDefault()
        setLines([])
        setScrollOffset(0)
        return
      }
      const action = controlAction[lower]
      if (action) {
        event.preventDefault()
        editTty(action)
        return
      }
    }

    if (event.altKey && lower === 'd') {
      event.preventDefault()
      editTty({ type: 'kill-word', direction: 1 })
      return
    }
    if (event.altKey && (lower === 'b' || lower === 'f')) {
      event.preventDefault()
      editTty({ type: 'move', direction: lower === 'b' ? -1 : 1, word: true })
      return
    }
    if (event.altKey && event.key === 'Backspace') {
      event.preventDefault()
      editTty({ type: 'kill-word', direction: -1 })
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      if (!suggestions.visible || !applySuggestion()) void submit()
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (suggestions.visible) {
        suggestions.setSelected((current) => moveSuggestion(
          current,
          event.key === 'ArrowDown' ? 'down' : 'up',
          suggestions.suggestions.length,
        ))
      } else {
        editTty({ type: 'history', direction: event.key === 'ArrowUp' ? -1 : 1 })
      }
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      editTty({
        type: 'move',
        direction: event.key === 'ArrowLeft' ? -1 : 1,
        word: event.ctrlKey || event.altKey,
      })
    } else if (event.key === 'Home') {
      event.preventDefault()
      editTty({ type: 'home' })
    } else if (event.key === 'End') {
      event.preventDefault()
      editTty({ type: 'end' })
    } else if (event.key === 'Backspace') {
      event.preventDefault()
      editTty({ type: 'backspace' })
    } else if (event.key === 'Delete') {
      event.preventDefault()
      editTty({ type: 'delete' })
    } else if (event.key === 'Tab') {
      event.preventDefault()
      applySuggestion()
    }
  }, [activateRitualTab, activateTerminalSize, append, applySuggestion, busy, chat,
    cycleTerminalSize, editTty, mode, ritualStage, setRitualStage, submit, suggestions,
    terminalSize])

  const insertText = useCallback((text: string) => {
    if (!busy) editTty({ type: 'insert', text })
  }, [busy, editTty])

  const scroll = useCallback((delta: number) => {
    setScrollOffset((current) => Math.max(0, Math.min(lines.length, current + delta)))
  }, [lines.length])

  return {
    lines, input: tty.value, cursor: tty.cursor, historyDepth: tty.history.length,
    busy, speaking, mode, scrollOffset, photoRequest, panelOpen, terminalSize,
    selectedGrave, burialStep: burial.step, suggestions,
    scroll, insertText, onKeyDown, applySuggestion, activateRitualTab, activateTerminalSize,
    onPhotoSelected: burial.selectPhoto,
  }
}
