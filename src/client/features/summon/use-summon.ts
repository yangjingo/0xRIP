import { useCallback, useEffect } from 'react'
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

  useEffect(() => {
    if (mode === 'chat') startAmbient()
    else stopAmbient()
    return () => stopAmbient()
  }, [mode])

  return useCallback(async (grave: Grave, message: string) => {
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
      })
      if (reply) speak(reply, grave.voiceId, setSpeaking)
    } catch {
      replaceLast({ text: 'SIGNAL LOST.', type: 'error' })
    } finally {
      setBusy(false)
    }
  }, [append, replaceLast, selectedGrave?.id, sessionId, setBusy, setSessionId, setSpeaking])
}
