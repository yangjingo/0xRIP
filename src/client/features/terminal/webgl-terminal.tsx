import { Hud, OrthographicCamera } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { BURIAL_STEPS } from '../burial/model'
import { playClick } from '../../hooks/sound'
import { useStore } from '../../store/store'
import { terminalChrome } from './model'
import { renderTerminalTexture, type TerminalTextureState } from './terminal-texture'
import { useTerminalController } from './use-terminal'

declare global {
  interface Window {
    __RIP_WEBGL__?: {
      mode: string
      input: string
      lines: string[]
      signal: string
      ritualStage: string
      selectedGraveId?: string
      speaking: boolean
      suggestionsVisible: boolean
      selectedSuggestion: number
    }
  }
}

function createTextureCanvas(aspect: number) {
  const canvas = document.createElement('canvas')
  canvas.width = aspect < 1 ? 720 : 1280
  canvas.height = Math.round(canvas.width / aspect)
  return canvas
}

export function WebGLTerminal() {
  const terminal = useTerminalController()
  const { connectionStatus, ritualStage } = useStore()
  const size = useThree((state) => state.size)
  const invalidate = useThree((state) => state.invalidate)
  const aspect = size.width / Math.max(1, size.height)
  const canvas = useMemo(() => createTextureCanvas(aspect), [aspect])
  const texture = useMemo(() => {
    const next = new THREE.CanvasTexture(canvas)
    next.colorSpace = THREE.SRGBColorSpace
    next.minFilter = THREE.LinearFilter
    next.magFilter = THREE.LinearFilter
    return next
  }, [canvas])
  const lastPhotoRequest = useRef(0)
  const lastAnimatedFrame = useRef(-1)
  const inputBuffer = useRef(terminal.input)
  inputBuffer.current = terminal.input

  const chrome = terminalChrome(
    terminal.mode,
    terminal.selectedGrave,
    terminal.burialStep,
    BURIAL_STEPS.length,
  )
  const renderState: TerminalTextureState = {
    mode: terminal.mode,
    lines: terminal.lines,
    input: terminal.input,
    busy: terminal.busy,
    speaking: terminal.speaking,
    scrollOffset: terminal.scrollOffset,
    header: chrome.header,
    hint: chrome.hint,
    prompt: chrome.prompt,
    selectedGraveId: terminal.selectedGrave?.id,
    signal: connectionStatus,
    ritualStage,
    suggestions: terminal.suggestions.suggestions,
    selectedSuggestion: terminal.suggestions.selected,
    suggestionsVisible: terminal.suggestions.visible,
  }
  const renderStateRef = useRef(renderState)
  renderStateRef.current = renderState

  useEffect(() => {
    renderTerminalTexture(canvas, renderState, performance.now() / 1000)
    texture.needsUpdate = true
    invalidate()
  }, [canvas, texture, terminal.lines, terminal.input, terminal.busy, terminal.speaking,
    terminal.scrollOffset, terminal.mode, terminal.burialStep, terminal.selectedGrave?.id,
    terminal.suggestions.suggestions, terminal.suggestions.selected, terminal.suggestions.visible,
    connectionStatus, ritualStage, invalidate])

  useFrame(({ clock }) => {
    const interval = terminal.busy || terminal.speaking ? 0.12 : 0.5
    const frame = Math.floor(clock.elapsedTime / interval)
    if (frame === lastAnimatedFrame.current) return
    lastAnimatedFrame.current = frame
    renderTerminalTexture(canvas, renderStateRef.current, clock.elapsedTime)
    texture.needsUpdate = true
  })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key === 'PageUp' || event.key === 'PageDown') {
        event.preventDefault()
        terminal.scroll(event.key === 'PageUp' ? 5 : -5)
        return
      }
      if (event.key === 'Backspace') {
        event.preventDefault()
        const next = inputBuffer.current.slice(0, -1)
        inputBuffer.current = next
        terminal.onInput(next)
        return
      }
      if (event.key.length === 1) {
        event.preventDefault()
        if (!terminal.busy) {
          playClick()
          const next = inputBuffer.current + event.key
          inputBuffer.current = next
          terminal.onInput(next)
        }
        return
      }
      terminal.onKeyDown(event)
    }
    const onPaste = (event: ClipboardEvent) => {
      const text = event.clipboardData?.getData('text')
      if (!text) return
      event.preventDefault()
      const next = inputBuffer.current + text.replace(/[\r\n]+/g, ' ')
      inputBuffer.current = next
      terminal.onInput(next)
    }
    const onWheel = (event: WheelEvent) => terminal.scroll(event.deltaY < 0 ? 3 : -3)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('paste', onPaste)
    window.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('paste', onPaste)
      window.removeEventListener('wheel', onWheel)
    }
  }, [terminal])

  useEffect(() => {
    if (!terminal.photoRequest || terminal.photoRequest === lastPhotoRequest.current) return
    lastPhotoRequest.current = terminal.photoRequest
    const picker = document.createElement('input')
    picker.type = 'file'
    picker.accept = 'image/*'
    picker.addEventListener('change', () => {
      const file = picker.files?.[0]
      if (file) terminal.onPhotoSelected(file)
    }, { once: true })
    picker.click()
  }, [terminal.photoRequest, terminal.onPhotoSelected])

  useEffect(() => {
    window.__RIP_WEBGL__ = {
      mode: terminal.mode,
      input: terminal.input,
      lines: terminal.lines.map((line) => line.text),
      signal: connectionStatus,
      ritualStage,
      selectedGraveId: terminal.selectedGrave?.id,
      speaking: terminal.speaking,
      suggestionsVisible: terminal.suggestions.visible,
      selectedSuggestion: terminal.suggestions.selected,
    }
    return () => { delete window.__RIP_WEBGL__ }
  }, [connectionStatus, ritualStage, terminal.input, terminal.lines, terminal.mode,
    terminal.selectedGrave?.id, terminal.speaking, terminal.suggestions.selected,
    terminal.suggestions.visible])

  useEffect(() => () => texture.dispose(), [texture])

  return (
    <Hud renderPriority={2}>
      <OrthographicCamera
        makeDefault
        position={[0, 0, 10]}
        left={-aspect}
        right={aspect}
        top={1}
        bottom={-1}
        near={0.1}
        far={100}
      />
      <mesh scale={[aspect * 2, 2, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={texture} transparent depthTest={false} toneMapped={false} />
      </mesh>
    </Hud>
  )
}
