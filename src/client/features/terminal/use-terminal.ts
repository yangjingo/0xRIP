import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { HELP_LINES } from '../../../shared/commands'
import { startRequiem, stopRequiem, playEnter } from '../../hooks/sound'
import { useSuggestions } from '../../hooks/suggestions'
import { useStore } from '../../store/store'
import { useBurialRitual } from '../burial/use-burial'
import { useDreamRitual } from '../dreams/use-dreams'
import { useSummonRitual } from '../summon/use-summon'
import {
  classifySubmission,
  commandTransition,
  graveListLines,
  INITIAL_LINES,
  planCommand,
  type TerminalLine,
  type TerminalMode,
} from './model'
import { completeSuggestion, moveSuggestion } from './suggestions'

export function useTerminalController() {
  const {
    graves, setGraves, selectGrave, selectedGrave,
    sessionId, setSessionId, setRitualStage,
  } = useStore()
  const suggestions = useSuggestions(graves)
  const [lines, setLines] = useState<TerminalLine[]>(INITIAL_LINES)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [mode, setMode] = useState<TerminalMode>('cmd')
  const [scrolledUp, setScrolledUp] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const outputRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const append = useCallback((...next: TerminalLine[]) => {
    setLines((current) => [...current, ...next])
  }, [])
  const replaceLast = useCallback((line: TerminalLine) => {
    setLines((current) => current.length ? [...current.slice(0, -1), line] : [line])
  }, [])
  const finishBurial = useCallback(() => {
    setMode('cmd')
    setRitualStage('arrive')
  }, [setRitualStage])
  const requestPhoto = useCallback(() => fileRef.current?.click(), [])
  const enterDream = useCallback(() => setRitualStage('dream'), [setRitualStage])

  const burial = useBurialRitual({
    graves, setGraves, append, requestPhoto, finish: finishBurial,
  })
  const dreams = useDreamRitual({ append, enterDream })
  const sendChat = useSummonRitual({
    mode, selectedGrave, sessionId, setSessionId,
    append, replaceLast, setBusy, setSpeaking,
  })

  useEffect(() => {
    if (!scrolledUp) outputRef.current?.scrollTo(0, outputRef.current.scrollHeight)
  }, [lines, scrolledUp])

  useEffect(() => {
    const focus = () => inputRef.current?.focus()
    document.addEventListener('click', focus)
    return () => document.removeEventListener('click', focus)
  }, [])

  useEffect(() => {
    if (selectedGrave && mode === 'cmd') {
      append(
        { text: `Selected: ${selectedGrave.id}  ${selectedGrave.name}`, type: 'system' },
        { text: `  "/summon ${selectedGrave.id}" to open channel.`, type: 'system' },
      )
    }
  }, [append, mode, selectedGrave?.id])

  const execute = useCallback(async (raw: string) => {
    const plan = planCommand(raw)
    append({ text: raw, type: 'input' })
    if (plan.type === 'unknown') {
      append({ text: `Unknown: ${plan.command}. /help for commands.`, type: 'error' })
      return
    }

    switch (plan.command) {
      case '/help':
        append(...HELP_LINES.map((text) => ({ text, type: 'system' as const })))
        return
      case '/list':
        append(...graveListLines(graves))
        return
      case '/bury':
        setMode(commandTransition('/bury').mode ?? 'bury')
        setRitualStage(commandTransition('/bury').stage ?? 'bury')
        burial.start()
        return
      case '/summon': {
        const [graveId, ...words] = plan.args
        if (!graveId) {
          append({ text: 'Usage: /summon <id> [msg]', type: 'error' })
          return
        }
        const grave = graves.find(({ id }) => id === graveId)
        if (!grave) {
          append({ text: `Soul not found: ${graveId}`, type: 'error' })
          return
        }
        selectGrave(grave)
        setRitualStage(commandTransition('/summon').stage ?? 'summon')
        if (grave.requiemUrl) startRequiem(grave.requiemUrl)
        if (words.length) {
          await sendChat(grave, words.join(' '))
          return
        }
        setMode('chat')
        append(
          { text: `Channel open: ${grave.name} [${graveId}]`, type: 'system' },
          { text: `"${grave.epitaph}"`, type: 'ghost' },
          { text: 'Speak. /quit to close.', type: 'system' },
        )
        return
      }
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
        return
      case '/quit':
        {
        const transition = commandTransition('/quit')
        append({ text: 'Channel closed.', type: 'system' })
        setMode(transition.mode ?? 'cmd')
        setRitualStage(transition.stage ?? 'leave')
        if (transition.stopRequiem) stopRequiem()
        return
        }
    }
  }, [append, burial, dreams, graves, selectGrave, sendChat, setRitualStage])

  const submit = useCallback(async () => {
    if (busy) return
    const intent = classifySubmission(mode, input, Boolean(selectedGrave))
    setInput('')
    suggestions.dismiss()
    if (intent.type === 'ignore') return
    if (intent.type !== 'chat') playEnter()
    if (intent.type === 'command') await execute(intent.raw)
    else if (intent.type === 'burial') await burial.submit(intent.response)
    else if (intent.type === 'chat' && selectedGrave) await sendChat(selectedGrave, intent.message)
    else if (intent.type === 'missing-grave') append({ text: 'No grave selected.', type: 'error' })
    else if (intent.type === 'not-command') append({ text: 'Not a command. Type / for suggestions.', type: 'system' })
  }, [append, burial, busy, execute, input, mode, selectedGrave, sendChat, suggestions])

  const applySuggestion = useCallback(() => {
    const suggestion = suggestions.suggestions[suggestions.selected]
    if (!suggestion) return false
    setInput(completeSuggestion(suggestion))
    suggestions.dismiss()
    return true
  }, [suggestions])

  const onKeyDown = useCallback((event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      if (!suggestions.visible || !applySuggestion()) void submit()
      return
    }
    if (!suggestions.visible) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      suggestions.setSelected((current) => moveSuggestion(
        current,
        event.key === 'ArrowDown' ? 'down' : 'up',
        suggestions.suggestions.length,
      ))
    } else if (event.key === 'Escape') {
      suggestions.dismiss()
    } else if (event.key === 'Tab') {
      event.preventDefault()
      applySuggestion()
    }
  }, [applySuggestion, submit, suggestions])

  const onInput = useCallback((value: string) => {
    setInput(value)
    suggestions.update(value)
  }, [suggestions])

  const onScroll = useCallback(() => {
    const output = outputRef.current
    if (output) setScrolledUp(output.scrollTop + output.clientHeight < output.scrollHeight - 20)
  }, [])

  return {
    lines, input, busy, speaking, mode, scrolledUp,
    selectedGrave, burialStep: burial.step, suggestions,
    fileRef, outputRef, inputRef,
    setScrolledUp, onScroll, onInput, onKeyDown, applySuggestion,
    onPhotoSelected: burial.selectPhoto,
  }
}
