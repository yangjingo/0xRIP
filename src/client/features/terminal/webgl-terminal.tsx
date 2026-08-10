import { Hud, OrthographicCamera } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { BURIAL_STEPS } from '../burial/model'
import { playKeyStrike, type KeyStrikeKind } from '../../hooks/sound'
import { useStore } from '../../store/store'
import { terminalChrome } from './model'
import {
  cameraResetControlAt,
  renderTerminalTexture,
  terminalRitualTabAt,
  terminalSizeControlAt,
  terminalTextureMetrics,
  type TerminalTextureState,
} from './terminal-texture'
import { useTerminalController } from './use-terminal'
import { terminalAnimationInterval } from './terminal-performance'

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
      agentCount: number
      panelOpen: boolean
      terminalSize: string
      cameraAzimuth: number
      cameraZoom: number
      cameraAligned: boolean
      cursor: number
      historyDepth: number
      keyStrike: number
      experience: 'isometric-memorial'
      memoryIngressState: string
      memoryRitualId?: number
      terminalPaints: number
    }
  }
}

function createTextureCanvas(width: number, height: number) {
  const metrics = terminalTextureMetrics(width, height, window.devicePixelRatio)
  const canvas = document.createElement('canvas')
  canvas.width = metrics.backingWidth
  canvas.height = metrics.backingHeight
  canvas.dataset.pixelRatio = String(metrics.pixelRatio)
  canvas.dataset.logicalWidth = String(metrics.logicalWidth)
  canvas.dataset.logicalHeight = String(metrics.logicalHeight)
  return canvas
}

export function WebGLTerminal() {
  const terminal = useTerminalController()
  const {
    connectionStatus, ritualStage, graves, memoryIngress, memoryRitual,
    setTerminalOpen, worldView,
  } = useStore()
  const size = useThree((state) => state.size)
  const invalidate = useThree((state) => state.invalidate)
  const canvasElement = useThree((state) => state.gl.domElement)
  const aspect = size.width / Math.max(1, size.height)
  const canvas = useMemo(() => createTextureCanvas(size.width, size.height), [size.height, size.width])
  const texture = useMemo(() => {
    const next = new THREE.CanvasTexture(canvas)
    next.colorSpace = THREE.SRGBColorSpace
    next.minFilter = THREE.LinearFilter
    next.magFilter = THREE.LinearFilter
    next.generateMipmaps = false
    return next
  }, [canvas])
  const lastPhotoRequest = useRef(0)
  const lastAnimatedFrame = useRef(-1)
  const keyStrike = useRef(0)
  const lastStrikeAt = useRef(-Infinity)
  const worldShortcutArmed = useRef(true)
  const paintRequest = useRef<number | null>(null)
  const terminalPaints = useRef(0)
  const terminalMesh = useRef<THREE.Mesh>(null)
  const terminalMaterial = useRef<THREE.MeshBasicMaterial>(null)
  const terminalRef = useRef(terminal)
  terminalRef.current = terminal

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
    hint: `${chrome.hint}  ALT+1..5 TABS  ALT+ENTER SIZE`,
    prompt: chrome.prompt,
    selectedGraveId: terminal.selectedGrave?.id,
    selectedGraveName: terminal.selectedGrave?.name,
    selectedEpitaph: terminal.selectedGrave?.epitaph,
    memoryIngressState: memoryIngress.state,
    memoryIngressFileName: memoryIngress.fileName,
    agentCount: graves.length,
    signal: connectionStatus,
    ritualStage,
    suggestions: terminal.suggestions.suggestions,
    selectedSuggestion: terminal.suggestions.selected,
    suggestionsVisible: terminal.suggestions.visible,
    panelOpen: terminal.panelOpen,
    terminalSize: terminal.terminalSize,
    worldViewAzimuth: worldView.azimuth,
    worldViewZoom: worldView.zoom,
    worldViewAligned: worldView.aligned,
    cursor: terminal.cursor,
    historyDepth: terminal.historyDepth,
    keyStrike: keyStrike.current,
    keyImpact: 0,
  }
  const renderStateRef = useRef(renderState)
  renderStateRef.current = renderState

  const paintNow = useCallback((elapsed: number) => {
    renderTerminalTexture(canvas, renderStateRef.current, elapsed)
    terminalPaints.current += 1
    if (window.__RIP_WEBGL__) window.__RIP_WEBGL__.terminalPaints = terminalPaints.current
    texture.needsUpdate = true
    invalidate()
  }, [canvas, invalidate, texture])

  const requestPaint = useCallback(() => {
    if (paintRequest.current !== null) return
    paintRequest.current = window.requestAnimationFrame((timestamp) => {
      paintRequest.current = null
      paintNow(timestamp / 1000)
    })
  }, [paintNow])

  useEffect(() => {
    requestPaint()
  }, [requestPaint, terminal.lines, terminal.input, terminal.busy, terminal.speaking,
    terminal.scrollOffset, terminal.mode, terminal.panelOpen, terminal.terminalSize,
    terminal.cursor, terminal.historyDepth,
    terminal.burialStep, terminal.selectedGrave?.id,
    terminal.suggestions.suggestions, terminal.suggestions.selected, terminal.suggestions.visible,
    connectionStatus, graves.length, ritualStage, memoryIngress.state, memoryIngress.fileName,
    worldView.azimuth, worldView.zoom, worldView.aligned])

  useEffect(() => () => {
    if (paintRequest.current !== null) window.cancelAnimationFrame(paintRequest.current)
    paintRequest.current = null
  }, [canvas, texture])

  useEffect(() => {
    setTerminalOpen(terminal.panelOpen)
    return () => setTerminalOpen(false)
  }, [setTerminalOpen, terminal.panelOpen])

  useEffect(() => {
    worldShortcutArmed.current = !terminal.panelOpen && !terminal.input
  }, [terminal.input, terminal.panelOpen])

  useFrame(({ clock }) => {
    const keyImpact = Math.max(0, 1 - (performance.now() - lastStrikeAt.current) / 90)
    renderStateRef.current.keyStrike = keyStrike.current
    const mesh = terminalMesh.current
    const material = terminalMaterial.current
    if (mesh) {
      const direction = keyStrike.current % 2 === 0 ? 1 : -1
      mesh.position.x = direction * keyImpact * 0.0014
      mesh.position.y = -keyImpact * 0.0022
    }
    if (material) {
      material.color.setRGB(1, 1 - keyImpact * 0.035, 1 - keyImpact * 0.05)
    }
    if (keyImpact > 0) invalidate()

    const state = renderStateRef.current
    const interval = terminalAnimationInterval(state.panelOpen, state.busy, state.speaking)
    if (interval === null || paintRequest.current !== null) return
    const frame = Math.floor(clock.elapsedTime / interval)
    if (frame === lastAnimatedFrame.current) return
    lastAnimatedFrame.current = frame
    paintNow(clock.elapsedTime)
  })

  useEffect(() => {
    const strike = (kind: KeyStrikeKind) => {
      keyStrike.current += 1
      lastStrikeAt.current = performance.now()
      renderStateRef.current.keyStrike = keyStrike.current
      playKeyStrike(kind)
      invalidate()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const terminal = terminalRef.current
      if (event.isComposing) return
      if (worldShortcutArmed.current && !event.ctrlKey && !event.metaKey && !event.altKey
        && event.key.toLowerCase() === 'r') {
        event.preventDefault()
        window.dispatchEvent(new Event('rip:camera-reset'))
        strike('control')
        return
      }
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'c') {
        event.preventDefault()
        if (terminal.input) void navigator.clipboard?.writeText(terminal.input).catch(() => {})
        strike('control')
        return
      }
      if (event.key === 'PageUp' || event.key === 'PageDown') {
        event.preventDefault()
        terminal.scroll(event.key === 'PageUp' ? 5 : -5)
        strike('control')
        return
      }
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault()
        worldShortcutArmed.current = false
        terminal.insertText(event.key)
        if (!terminal.busy) strike(event.key === ' ' ? 'space' : 'key')
        return
      }
      terminal.onKeyDown(event)
      if (!['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(event.key)) {
        strike(event.key === 'Enter' ? 'enter' : 'control')
      }
    }
    const onPaste = (event: ClipboardEvent) => {
      const terminal = terminalRef.current
      const text = event.clipboardData?.getData('text')
      if (!text) return
      event.preventDefault()
      terminal.insertText(text.replace(/[\r\n]+/g, ' '))
      strike('control')
    }
    const onCompositionEnd = (event: CompositionEvent) => {
      const terminal = terminalRef.current
      if (!event.data) return
      terminal.insertText(event.data)
      strike('key')
    }
    const onWheel = (event: WheelEvent) => {
      const terminal = terminalRef.current
      if (terminal.panelOpen) terminal.scroll(event.deltaY < 0 ? 3 : -3)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('paste', onPaste)
    window.addEventListener('compositionend', onCompositionEnd)
    window.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('paste', onPaste)
      window.removeEventListener('compositionend', onCompositionEnd)
      window.removeEventListener('wheel', onWheel)
    }
  }, [invalidate])

  useEffect(() => {
    const hitTest = (event: PointerEvent) => {
      const bounds = canvasElement.getBoundingClientRect()
      const logicalWidth = Number(canvas.dataset.logicalWidth)
      const logicalHeight = Number(canvas.dataset.logicalHeight)
      const x = ((event.clientX - bounds.left) / bounds.width) * logicalWidth
      const y = ((event.clientY - bounds.top) / bounds.height) * logicalHeight
      const stage = terminalRitualTabAt(
        logicalWidth,
        logicalHeight,
        terminal.mode,
        terminal.panelOpen,
        terminal.terminalSize,
        x,
        y,
      )
      const size = terminalSizeControlAt(
        logicalWidth,
        logicalHeight,
        terminal.mode,
        terminal.panelOpen,
        terminal.terminalSize,
        x,
        y,
      )
      const resetView = cameraResetControlAt(logicalWidth, logicalHeight, terminal.panelOpen, x, y)
      return { stage, size, resetView }
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = hitTest(event)
      if (!target.stage && !target.size && !target.resetView) return
      event.preventDefault()
      event.stopImmediatePropagation()
      canvasElement.focus()
      if (target.resetView) window.dispatchEvent(new Event('rip:camera-reset'))
      else if (target.size) terminal.activateTerminalSize(target.size)
      else if (target.stage) void terminal.activateRitualTab(target.stage)
    }
    const onPointerMove = (event: PointerEvent) => {
      const target = hitTest(event)
      if (target.stage || target.size || target.resetView) canvasElement.style.cursor = 'pointer'
      else if (canvasElement.style.cursor === 'pointer') {
        canvasElement.style.cursor = terminal.panelOpen ? 'default' : 'grab'
      }
    }
    const onPointerLeave = () => {
      canvasElement.style.cursor = terminal.panelOpen ? 'default' : 'grab'
    }

    canvasElement.addEventListener('pointerdown', onPointerDown, { capture: true })
    canvasElement.addEventListener('pointermove', onPointerMove)
    canvasElement.addEventListener('pointerleave', onPointerLeave)
    return () => {
      canvasElement.removeEventListener('pointerdown', onPointerDown, { capture: true })
      canvasElement.removeEventListener('pointermove', onPointerMove)
      canvasElement.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [canvas, canvasElement, terminal.activateRitualTab, terminal.activateTerminalSize,
    terminal.mode, terminal.panelOpen, terminal.terminalSize])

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
      agentCount: graves.length,
      panelOpen: terminal.panelOpen,
      terminalSize: terminal.terminalSize,
      cameraAzimuth: worldView.azimuth,
      cameraZoom: worldView.zoom,
      cameraAligned: worldView.aligned,
      cursor: terminal.cursor,
      historyDepth: terminal.historyDepth,
      keyStrike: keyStrike.current,
      experience: 'isometric-memorial',
      memoryIngressState: memoryIngress.state,
      memoryRitualId: memoryRitual?.id,
      terminalPaints: terminalPaints.current,
    }
    return () => { delete window.__RIP_WEBGL__ }
  }, [connectionStatus, graves.length, ritualStage, memoryIngress.state, memoryRitual?.id,
    terminal.input, terminal.lines, terminal.mode,
    terminal.selectedGrave?.id, terminal.speaking, terminal.panelOpen, terminal.terminalSize,
    terminal.cursor,
    terminal.historyDepth, terminal.suggestions.selected,
    terminal.suggestions.visible, worldView.azimuth, worldView.zoom, worldView.aligned])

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
      <mesh ref={terminalMesh} scale={[aspect * 2, 2, 1]} raycast={() => null}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial ref={terminalMaterial} map={texture} transparent depthTest={false} toneMapped={false} />
      </mesh>
    </Hud>
  )
}
