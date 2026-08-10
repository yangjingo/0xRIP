import { useCallback, useEffect, useRef } from 'react'
import type { Grave } from '../../../shared/contracts'
import { summonApi } from '../../api/client'
import { playEnter, speak, startAmbient, stopAmbient } from '../../hooks/sound'
import type { TerminalLine, TerminalMode } from '../terminal/model'
import { createTerminalStreamBuffer } from '../terminal/terminal-performance'
import {
  agentHandle,
  buildAgentExchangePrompt,
  type AgentExchangeMode,
} from './collaboration'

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

  const openRequest = useCallback(() => {
    const controller = new AbortController()
    activeRequest.current?.abort()
    activeRequest.current = controller
    setBusy(true)
    return controller
  }, [setBusy])

  const streamTurn = useCallback(async (
    controller: AbortController,
    grave: Grave,
    activeSession: string,
    message: string,
  ) => {
    const label = `${agentHandle(grave)} ${grave.name}`
    append({ text: `${label}> `, type: 'ghost' })
    const stream = createTerminalStreamBuffer((reply) => {
      replaceLast({ text: `${label}> ${reply}`, type: 'ghost' })
    })
    try {
      await summonApi.streamChat(grave.id, { message, session_id: activeSession }, stream.push, controller.signal)
      return stream.flush()
    } catch (error) {
      stream.cancel()
      throw error
    }
  }, [append, replaceLast])

  const send = useCallback(async (grave: Grave, message: string) => {
    const controller = openRequest()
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
      const stream = createTerminalStreamBuffer((reply) => {
        replaceLast({ text: reply, type: 'ghost' })
      })
      let reply = ''
      try {
        await summonApi.streamChat(grave.id, { message, session_id: activeSession }, stream.push, controller.signal)
        reply = stream.flush()
      } catch (error) {
        stream.cancel()
        throw error
      }
      if (reply) speak(reply, grave.voiceId, setSpeaking)
    } catch {
      replaceLast(controller.signal.aborted
        ? { text: '^C  request interrupted', type: 'system' }
        : { text: 'SIGNAL LOST.', type: 'error' })
    } finally {
      if (activeRequest.current === controller) activeRequest.current = null
      setBusy(false)
    }
  }, [append, openRequest, replaceLast, selectedGrave?.id, sessionId, setBusy, setSessionId, setSpeaking])

  const exchange = useCallback(async (
    exchangeMode: AgentExchangeMode,
    primary: Grave,
    peer: Grave,
    subject: string,
  ) => {
    const controller = openRequest()
    playEnter()
    append(
      {
        text: `${exchangeMode === 'collab' ? 'COLLAB' : 'DIALOGUE'} LINK // ${agentHandle(primary)} <-> ${agentHandle(peer)}`,
        type: 'system',
      },
      { text: subject, type: 'input' },
    )

    try {
      let primarySession = selectedGrave?.id === primary.id ? sessionId : null
      if (!primarySession) {
        primarySession = (await summonApi.createSession(primary.id)).session_id
        if (selectedGrave?.id === primary.id) setSessionId(primarySession)
      }
      const peerSession = (await summonApi.createSession(peer.id)).session_id
      const opening = await streamTurn(
        controller,
        primary,
        primarySession,
        buildAgentExchangePrompt(exchangeMode, 'open', primary, peer, subject),
      )
      const response = await streamTurn(
        controller,
        peer,
        peerSession,
        buildAgentExchangePrompt(exchangeMode, 'respond', peer, primary, subject, opening),
      )
      const synthesis = await streamTurn(
        controller,
        primary,
        primarySession,
        buildAgentExchangePrompt(
          exchangeMode,
          'synthesize',
          primary,
          peer,
          subject,
          `${primary.name}: ${opening}\n${peer.name}: ${response}`,
        ),
      )
      if (synthesis) speak(synthesis, primary.voiceId, setSpeaking)
    } catch {
      replaceLast(controller.signal.aborted
        ? { text: '^C  Agent exchange interrupted', type: 'system' }
        : { text: 'COLLAB SIGNAL LOST.', type: 'error' })
    } finally {
      if (activeRequest.current === controller) activeRequest.current = null
      setBusy(false)
    }
  }, [append, openRequest, replaceLast, selectedGrave?.id, sessionId, setBusy, setSessionId,
    setSpeaking, streamTurn])

  const cancel = useCallback(() => activeRequest.current?.abort(), [])

  return { send, exchange, cancel }
}
