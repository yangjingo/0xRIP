import { useCallback, useEffect, useRef } from 'react'
import type { Grave } from '../../../shared/contracts'
import { summonApi } from '../../api/client'
import { playEnter, speak, startAmbient, stopAmbient } from '../../hooks/sound'
import type { TerminalLine, TerminalMode } from '../terminal/model'

interface SummonRitualOptions {
  mode: TerminalMode
  selectedGrave: Grave | null
  sessionId: string | null
  setSessionId: (sessionId: string | null) => void
  append: (...lines: TerminalLine[]) => void
  replaceLast: (line: TerminalLine) => void
  setBusy: (busy: boolean) => void
  setSpeaking: (speaking: boolean) => void
}

/** Owns session creation, SSE consumption, speech, and summon ambience. */
export function useSummonRitual(options: SummonRitualOptions) {
  const {
    mode, selectedGrave, sessionId, setSessionId,
    append, replaceLast, setBusy, setSpeaking,
  } = options
  const activeRequest = useRef<AbortController | null>(null)

  useEffect(() => {
    if (mode === 'chat') startAmbient()
    else stopAmbient()
    return () => stopAmbient()
  }, [mode])

  const send = useCallback(async (grave: Grave, message: string) => {
    const controller = new AbortController()
    activeRequest.current?.abort()
    activeRequest.current = controller
    setBusy(true)
    playEnter()
    append(
      { text: `You: ${message}`, type: 'input' },
      { text: '', type: 'ghost' },
    )

    try {
      let activeSession = selectedGrave?.id === grave.id ? sessionId : null
      if (!activeSession) {
        activeSession = (await summonApi.createSession(grave.id)).session_id
        setSessionId(activeSession)
      }
      let reply = ''
      await summonApi.streamChat(grave.id, { message, session_id: activeSession }, (delta) => {
        reply += delta
        replaceLast({ text: reply, type: 'ghost' })
      }, controller.signal)
      if (reply) speak(reply, grave.voiceId, setSpeaking)
    } catch {
      replaceLast(controller.signal.aborted
        ? { text: '^C  request interrupted', type: 'system' }
        : { text: 'SIGNAL LOST.', type: 'error' })
    } finally {
      if (activeRequest.current === controller) activeRequest.current = null
      setBusy(false)
    }
  }, [append, replaceLast, selectedGrave?.id, sessionId, setBusy, setSessionId, setSpeaking])

  const cancel = useCallback(() => activeRequest.current?.abort(), [])

  return { send, cancel }
}
