import type { RitualStage, TerminalLine, TerminalMode, TerminalSize } from './model'
import type { TerminalSuggestion } from './suggestions'
import type { MemoryIngressState } from '../../store/store'

export interface TerminalTextureState {
  mode: TerminalMode
  lines: TerminalLine[]
  input: string
  busy: boolean
  speaking: boolean
  scrollOffset: number
  header: string
  hint: string
  prompt: string
  selectedGraveId?: string
  selectedGraveName?: string
  selectedEpitaph?: string
  memoryIngressState: MemoryIngressState
  memoryIngressFileName?: string
  agentCount: number
  signal: 'STABLE' | 'SEVERED'
  ritualStage: RitualStage
  suggestions: TerminalSuggestion[]
  selectedSuggestion: number
  suggestionsVisible: boolean
  panelOpen: boolean
  terminalSize: TerminalSize
  worldViewAzimuth: number
  worldViewZoom: number
  worldViewAligned: boolean
  cursor: number
  historyDepth: number
  keyStrike: number
  keyImpact: number
}

const PALETTE = {
  ivory: '#eee8dc',
  paper: '#c9c1b3',
  muted: '#85847e',
  dim: '#505351',
  faint: '#292c2c',
  ink: '#111314',
  void: '#08090a',
  signal: '#a84d3f',
  signalLight: '#d98268',
}

const MIN_LANDSCAPE_WIDTH = 1280
const MIN_PORTRAIT_WIDTH = 720
const MIN_TEXTURE_DENSITY = 1.5
const MAX_TEXTURE_DENSITY = 2
const MAX_TEXTURE_SIZE = 4096

export const TERMINAL_RITUAL_TABS: ReadonlyArray<{ stage: RitualStage; label: string }> = [
  { stage: 'arrive', label: 'ARRIVE' },
  { stage: 'bury', label: 'BURY' },
  { stage: 'summon', label: 'SUMMON' },
  { stage: 'dream', label: 'DREAM' },
  { stage: 'leave', label: 'LEAVE' },
]

export const TERMINAL_SIZE_CONTROLS: ReadonlyArray<{ size: TerminalSize; label: string }> = [
  { size: 'docked', label: 'DOCK' },
  { size: 'expanded', label: 'LARGE' },
  { size: 'fullscreen', label: 'FULL' },
]

export interface TerminalTextureMetrics {
  logicalWidth: number
  logicalHeight: number
  pixelRatio: number
  backingWidth: number
  backingHeight: number
}

export function terminalTextureMetrics(
  viewportWidth: number,
  viewportHeight: number,
  devicePixelRatio = 1,
): TerminalTextureMetrics {
  const safeWidth = Math.max(1, viewportWidth)
  const safeHeight = Math.max(1, viewportHeight)
  const aspect = safeWidth / safeHeight
  const logicalWidth = Math.round(Math.max(
    aspect < 1 ? MIN_PORTRAIT_WIDTH : MIN_LANDSCAPE_WIDTH,
    safeWidth,
  ))
  const logicalHeight = Math.round(logicalWidth / aspect)
  const targetDensity = Math.min(
    MAX_TEXTURE_DENSITY,
    Math.max(MIN_TEXTURE_DENSITY, devicePixelRatio),
  )
  const pixelRatio = Math.min(
    targetDensity,
    MAX_TEXTURE_SIZE / logicalWidth,
    MAX_TEXTURE_SIZE / logicalHeight,
  )

  return {
    logicalWidth,
    logicalHeight,
    pixelRatio,
    backingWidth: Math.round(logicalWidth * pixelRatio),
    backingHeight: Math.round(logicalHeight * pixelRatio),
  }
}

interface TerminalPanelGeometry {
  portrait: boolean
  unit: number
  margin: number
  terminalX: number
  terminalY: number
  terminalWidth: number
  terminalHeight: number
  channelHeaderHeight: number
  tabsHeight: number
}

function terminalPanelGeometry(
  width: number,
  height: number,
  mode: TerminalMode,
  terminalSize: TerminalSize,
): TerminalPanelGeometry {
  const portrait = height > width * 1.15
  const unit = Math.max(1, width / (portrait ? 720 : 1280))
  const margin = Math.round(width * (portrait ? 0.05 : 0.035))
  const channelOpen = mode === 'chat' || mode === 'bury'
  const dockedHeight = portrait
    ? Math.round(height * (channelOpen ? 0.39 : 0.23))
    : Math.round((channelOpen ? 270 : 170) * unit)
  const terminalHeight = terminalSize === 'fullscreen'
    ? height - margin * 2
    : terminalSize === 'expanded'
      ? Math.round(height * (portrait ? 0.62 : 0.64))
      : dockedHeight
  const terminalWidth = width - margin * 2
  const channelHeaderHeight = Math.round((portrait ? 72 : 42) * unit)
  const tabsHeight = Math.round((portrait ? 38 : 30) * unit)

  return {
    portrait,
    unit,
    margin,
    terminalX: margin,
    terminalY: height - margin - terminalHeight,
    terminalWidth,
    terminalHeight,
    channelHeaderHeight,
    tabsHeight,
  }
}

function terminalSizeControlGeometry(geometry: TerminalPanelGeometry) {
  const buttonWidth = (geometry.portrait ? 76 : 56) * geometry.unit
  const gap = (geometry.portrait ? 6 : 4) * geometry.unit
  const groupWidth = buttonWidth * TERMINAL_SIZE_CONTROLS.length + gap * (TERMINAL_SIZE_CONTROLS.length - 1)
  const verticalInset = (geometry.portrait ? 6 : 8) * geometry.unit
  return {
    buttonWidth,
    gap,
    groupWidth,
    x: geometry.terminalX + geometry.terminalWidth - 14 * geometry.unit - groupWidth,
    y: geometry.terminalY + verticalInset,
    height: geometry.channelHeaderHeight - verticalInset * 2,
  }
}

export function terminalRitualTabAt(
  width: number,
  height: number,
  mode: TerminalMode,
  panelOpen: boolean,
  terminalSize: TerminalSize,
  x: number,
  y: number,
): RitualStage | null {
  if (!panelOpen) return null
  const geometry = terminalPanelGeometry(width, height, mode, terminalSize)
  const tabsY = geometry.terminalY + geometry.channelHeaderHeight

  if (x < geometry.terminalX || x > geometry.terminalX + geometry.terminalWidth
    || y < tabsY || y > tabsY + geometry.tabsHeight) return null
  const index = Math.min(
    TERMINAL_RITUAL_TABS.length - 1,
    Math.floor(((x - geometry.terminalX) / geometry.terminalWidth) * TERMINAL_RITUAL_TABS.length),
  )
  return TERMINAL_RITUAL_TABS[index]?.stage ?? null
}

export function terminalSizeControlAt(
  width: number,
  height: number,
  mode: TerminalMode,
  panelOpen: boolean,
  terminalSize: TerminalSize,
  x: number,
  y: number,
): TerminalSize | null {
  if (!panelOpen) return null
  const controls = terminalSizeControlGeometry(terminalPanelGeometry(width, height, mode, terminalSize))
  if (y < controls.y || y > controls.y + controls.height) return null
  const offset = x - controls.x
  if (offset < 0 || offset > controls.groupWidth) return null
  const stride = controls.buttonWidth + controls.gap
  const index = Math.floor(offset / stride)
  if (index >= TERMINAL_SIZE_CONTROLS.length || offset - index * stride > controls.buttonWidth) return null
  return TERMINAL_SIZE_CONTROLS[index]?.size ?? null
}

function cameraResetGeometry(width: number, height: number) {
  const portrait = height > width * 1.15
  const unit = Math.max(1, width / (portrait ? 720 : 1280))
  const margin = Math.round(width * (portrait ? 0.05 : 0.035))
  const controlWidth = (portrait ? 132 : 112) * unit
  const controlHeight = (portrait ? 52 : 34) * unit
  return {
    portrait,
    unit,
    margin,
    x: width - margin - controlWidth,
    y: height - margin - controlHeight,
    width: controlWidth,
    height: controlHeight,
  }
}

export function cameraResetControlAt(
  width: number,
  height: number,
  panelOpen: boolean,
  x: number,
  y: number,
) {
  if (panelOpen) return false
  const control = cameraResetGeometry(width, height)
  return x >= control.x && x <= control.x + control.width
    && y >= control.y && y <= control.y + control.height
}

function monoFont(size: number, weight = 400) {
  return `${weight} ${size}px "Cascadia Code", "JetBrains Mono", Consolas, monospace`
}

function displayFont(size: number, weight = 600) {
  return `${weight} ${size}px "Palatino Linotype", Palatino, Georgia, serif`
}

function drawText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  size: number,
  weight = 400,
  family: 'mono' | 'display' = 'mono',
) {
  context.fillStyle = color
  context.font = family === 'display' ? displayFont(size, weight) : monoFont(size, weight)
  context.fillText(text, x, y)
}

function wrapText(context: CanvasRenderingContext2D, text: string, width: number) {
  if (!text) return ['']
  const words = text.split(/(\s+)/)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const next = current + word
    if (current && context.measureText(next).width > width) {
      lines.push(current.trimEnd())
      current = word.trimStart()
    } else {
      current = next
    }
  }
  if (current || !lines.length) lines.push(current.trimEnd())
  return lines
}

function drawCorner(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  length: number,
) {
  context.beginPath()
  context.moveTo(x + dx * length, y)
  context.lineTo(x, y)
  context.lineTo(x, y + dy * length)
  context.stroke()
}

function lineColor(type: TerminalLine['type']) {
  if (type === 'ghost') return PALETTE.ivory
  if (type === 'input') return PALETTE.paper
  if (type === 'error') return PALETTE.signalLight
  if (type === 'system') return PALETTE.muted
  return PALETTE.paper
}

function linePrefix(type: TerminalLine['type']) {
  if (type === 'ghost') return 'AI>'
  if (type === 'input') return 'YOU>'
  if (type === 'error') return 'ERR'
  if (type === 'system') return '::'
  return ' '
}

function agentState(state: TerminalTextureState) {
  if (state.memoryIngressState === 'uploading') return 'MEMORY WRITE'
  if (state.memoryIngressState === 'absorbing') return 'MEMORY ABSORB'
  if (state.memoryIngressState === 'error') return 'MEMORY ERROR'
  if (state.busy) return 'THINKING'
  if (state.speaking) return 'TRANSMITTING'
  if (state.ritualStage === 'summon') return 'CHANNEL OPEN'
  if (state.ritualStage === 'dream') return 'DREAMING'
  if (state.selectedGraveId) return 'LINK READY'
  return 'PATROLLING'
}

function drawRitualTabs(
  context: CanvasRenderingContext2D,
  state: TerminalTextureState,
  x: number,
  y: number,
  width: number,
  height: number,
  unit: number,
  fontSize: number,
) {
  const activeIndex = Math.max(0, TERMINAL_RITUAL_TABS.findIndex((tab) => tab.stage === state.ritualStage))
  const tabWidth = width / TERMINAL_RITUAL_TABS.length

  context.fillStyle = 'rgba(8,9,10,0.86)'
  context.fillRect(x, y, width, height)

  TERMINAL_RITUAL_TABS.forEach((tab, index) => {
    const tabX = x + tabWidth * index
    const active = index === activeIndex
    const completed = index < activeIndex

    if (active) {
      context.fillStyle = 'rgba(168,77,63,0.18)'
      context.fillRect(tabX, y, tabWidth, height)
      context.fillStyle = PALETTE.signalLight
      context.fillRect(tabX + 10 * unit, y + height - Math.max(2, 2 * unit), tabWidth - 20 * unit, Math.max(2, 2 * unit))
    }

    if (index > 0) {
      context.fillStyle = 'rgba(201,193,179,0.12)'
      context.fillRect(tabX, y + 8 * unit, Math.max(1, unit * 0.7), height - 16 * unit)
    }

    const numberColor = active ? PALETTE.signalLight : completed ? PALETTE.paper : PALETTE.dim
    const labelColor = active ? PALETTE.ivory : completed ? PALETTE.muted : PALETTE.dim
    const centerX = tabX + tabWidth / 2
    const baseline = y + height * 0.62
    context.textAlign = 'center'
    drawText(context, String(index + 1).padStart(2, '0'), centerX - 32 * unit, baseline,
      numberColor, fontSize, active ? 700 : 500)
    drawText(context, tab.label, centerX + 18 * unit, baseline,
      labelColor, fontSize, active ? 700 : 500)
  })
  context.textAlign = 'left'
}

function drawTerminalSizeControls(
  context: CanvasRenderingContext2D,
  state: TerminalTextureState,
  geometry: TerminalPanelGeometry,
  fontSize: number,
) {
  const controls = terminalSizeControlGeometry(geometry)
  TERMINAL_SIZE_CONTROLS.forEach((control, index) => {
    const x = controls.x + index * (controls.buttonWidth + controls.gap)
    const active = control.size === state.terminalSize
    context.fillStyle = active ? 'rgba(168,77,63,0.24)' : 'rgba(8,9,10,0.72)'
    context.fillRect(x, controls.y, controls.buttonWidth, controls.height)
    context.strokeStyle = active ? 'rgba(217,130,104,0.82)' : 'rgba(201,193,179,0.18)'
    context.lineWidth = Math.max(1, geometry.unit * 0.7)
    context.strokeRect(x, controls.y, controls.buttonWidth, controls.height)
    if (active) {
      context.fillStyle = PALETTE.signalLight
      context.fillRect(x + 7 * geometry.unit, controls.y + controls.height - Math.max(2, 2 * geometry.unit),
        controls.buttonWidth - 14 * geometry.unit, Math.max(2, 2 * geometry.unit))
    }
    context.textAlign = 'center'
    drawText(context, control.label, x + controls.buttonWidth / 2,
      controls.y + controls.height * 0.66, active ? PALETTE.ivory : PALETTE.dim,
      fontSize, active ? 700 : 500)
  })
  context.textAlign = 'left'
}

export function renderTerminalTexture(
  canvas: HTMLCanvasElement,
  state: TerminalTextureState,
  elapsed: number,
) {
  const context = canvas.getContext('2d')
  if (!context) return
  const pixelRatio = Number(canvas.dataset.pixelRatio) || 1
  const width = Number(canvas.dataset.logicalWidth) || canvas.width / pixelRatio
  const height = Number(canvas.dataset.logicalHeight) || canvas.height / pixelRatio
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  const portrait = height > width * 1.15
  const unit = Math.max(1, width / (portrait ? 720 : 1280))
  const margin = Math.round(width * (portrait ? 0.05 : 0.035))
  const bodySize = Math.round((portrait ? 22 : 14) * unit)
  const smallSize = Math.round((portrait ? 14 : 10) * unit)
  const lineHeight = Math.round((portrait ? 32 : 23) * unit)

  context.clearRect(0, 0, width, height)

  // A quiet edge vignette frames the world without turning it into a backdrop.
  const vignette = context.createRadialGradient(
    width * 0.38, height * 0.42, width * 0.08,
    width * 0.45, height * 0.46, Math.max(width, height) * 0.74,
  )
  vignette.addColorStop(0, 'rgba(8,9,10,0)')
  vignette.addColorStop(0.72, 'rgba(8,9,10,0.05)')
  vignette.addColorStop(1, 'rgba(8,9,10,0.58)')
  context.fillStyle = vignette
  context.fillRect(0, 0, width, height)

  context.strokeStyle = 'rgba(201,193,179,0.34)'
  context.lineWidth = Math.max(1, unit)
  const cornerLength = Math.round(24 * unit)
  drawCorner(context, margin / 2, margin / 2, 1, 1, cornerLength)
  drawCorner(context, width - margin / 2, margin / 2, -1, 1, cornerLength)
  drawCorner(context, margin / 2, height - margin / 2, 1, -1, cornerLength)
  drawCorner(context, width - margin / 2, height - margin / 2, -1, -1, cornerLength)

  // Memorial identity: editorial type paired with the utilitarian console.
  drawText(context, '0xRIP', margin, margin + 27 * unit, PALETTE.ivory, Math.round((portrait ? 30 : 31) * unit), 600, 'display')
  drawText(context, 'THE IMPOSSIBLE MEMORIAL', margin, margin + 48 * unit, PALETTE.muted, smallSize, 600)
  context.fillStyle = PALETTE.signal
  context.fillRect(margin, margin + 58 * unit, Math.round(46 * unit), Math.max(2, Math.round(2 * unit)))

  context.textAlign = 'right'
  drawText(context, `SIGNAL ${state.signal}`, width - margin, margin + 20 * unit,
    state.signal === 'STABLE' ? PALETTE.paper : PALETTE.signalLight, smallSize, 600)
  drawText(context, `AGENTS ${String(state.agentCount).padStart(2, '0')} // ${agentState(state)}`,
    width - margin, margin + 42 * unit, PALETTE.muted, smallSize)
  drawText(
    context,
    `VIEW ${String(state.worldViewAzimuth).padStart(3, '0')}° // ZOOM ${state.worldViewZoom.toFixed(1)}X // ${state.worldViewAligned ? 'ALIGN' : 'FREE'}`,
    width - margin,
    margin + 60 * unit,
    state.worldViewAligned ? PALETTE.signalLight : PALETTE.dim,
    smallSize,
    600,
  )
  context.textAlign = 'left'

  // The agent readout anchors the NPC game loop while leaving the architecture exposed.
  const readoutY = margin + Math.round((portrait ? 70 : 72) * unit)
  const readoutWidth = portrait ? width - margin * 2 : Math.round(360 * unit)
  context.fillStyle = 'rgba(8,9,10,0.62)'
  context.fillRect(margin, readoutY, readoutWidth, Math.round((portrait ? 92 : 104) * unit))
  context.fillStyle = PALETTE.signal
  context.fillRect(margin, readoutY, Math.max(2, Math.round(3 * unit)), Math.round((portrait ? 92 : 104) * unit))
  drawText(context, state.selectedGraveName ? 'ACTIVE AGENT // CHANNEL AVAILABLE' : 'AGENT NPC NETWORK',
    margin + 16 * unit, readoutY + 24 * unit, PALETTE.muted, smallSize, 600)
  drawText(context, state.selectedGraveName ?? `${state.agentCount} memory souls roam the monument`,
    margin + 16 * unit, readoutY + 51 * unit, PALETTE.ivory, bodySize, 600)
  const memoryReadout = state.memoryIngressState === 'uploading'
    ? `WRITING ${state.memoryIngressFileName ?? 'IMAGE'} TO DURABLE MEMORY...`
    : state.memoryIngressState === 'absorbing'
      ? `ABSORBING ${state.memoryIngressFileName ?? 'IMAGE'} // SIGNAL LOCKED`
      : state.memoryIngressState === 'error'
        ? 'MEMORY WRITE FAILED // DROP OR PASTE TO RETRY'
        : state.selectedGraveId
          ? 'DROP OR PASTE IMAGE // WRITE TO AGENT MEMORY'
          : 'CLICK AN AGENT TO TALK  //  TYPE / FOR TTY CONSOLE'
  drawText(context, memoryReadout, margin + 16 * unit, readoutY + 77 * unit,
    state.memoryIngressState === 'error' ? PALETTE.signalLight : PALETTE.muted, smallSize)

  const terminalVisible = state.panelOpen
  if (terminalVisible) {
  context.save()
  const strikeDirection = state.keyStrike % 2 === 0 ? 1 : -1
  context.translate(
    strikeDirection * state.keyImpact * Math.max(0.5, unit * 0.7),
    state.keyImpact * Math.max(0.8, unit * 1.25),
  )
  const panelGeometry = terminalPanelGeometry(width, height, state.mode, state.terminalSize)
  const {
    terminalX, terminalY, terminalWidth, terminalHeight,
    channelHeaderHeight, tabsHeight,
  } = panelGeometry
  const headerHeight = channelHeaderHeight + tabsHeight
  const inputHeight = Math.round((portrait ? 70 : 54) * unit)
  const innerX = terminalX + Math.round((portrait ? 20 : 19) * unit)
  const innerWidth = terminalWidth - Math.round((portrait ? 40 : 38) * unit)

  context.fillStyle = 'rgba(3,5,4,0.965)'
  context.fillRect(terminalX, terminalY, terminalWidth, terminalHeight)
  context.strokeStyle = 'rgba(201,193,179,0.72)'
  context.strokeRect(terminalX, terminalY, terminalWidth, terminalHeight)
  context.strokeStyle = 'rgba(168,77,63,0.42)'
  context.strokeRect(terminalX + 4 * unit, terminalY + 4 * unit,
    terminalWidth - 8 * unit, terminalHeight - 8 * unit)
  context.fillStyle = PALETTE.signal
  context.fillRect(terminalX, terminalY, terminalWidth, Math.max(2, Math.round(3 * unit)))
  if (state.keyImpact > 0) {
    context.fillStyle = `rgba(217,130,104,${(state.keyImpact * 0.24).toFixed(3)})`
    context.fillRect(terminalX + 5 * unit, terminalY + 5 * unit,
      terminalWidth - 10 * unit, Math.max(1, Math.round(2 * unit)))
  }

  context.fillStyle = 'rgba(201,193,179,0.075)'
  context.fillRect(terminalX, terminalY, terminalWidth, headerHeight)
  context.beginPath()
  context.moveTo(terminalX, terminalY + channelHeaderHeight)
  context.lineTo(terminalX + terminalWidth, terminalY + channelHeaderHeight)
  context.strokeStyle = PALETTE.faint
  context.stroke()

  context.fillStyle = PALETTE.signalLight
  context.fillRect(innerX, terminalY + (portrait ? 27 : 20) * unit,
    Math.max(4, Math.round(5 * unit)), Math.max(4, Math.round(5 * unit)))
  drawText(context, state.header, innerX + 15 * unit,
    terminalY + (portrait ? 37 : 28) * unit, PALETTE.paper, smallSize, 700)
  if (!portrait) {
    const controls = terminalSizeControlGeometry(panelGeometry)
    context.textAlign = 'right'
    drawText(context, state.hint, controls.x - 12 * unit, terminalY + 28 * unit, PALETTE.dim, smallSize)
    context.textAlign = 'left'
  }
  drawTerminalSizeControls(context, state, panelGeometry, Math.round((portrait ? 13 : 9) * unit))
  drawRitualTabs(
    context,
    state,
    terminalX,
    terminalY + channelHeaderHeight,
    terminalWidth,
    tabsHeight,
    unit,
    Math.round((portrait ? 16 : 10) * unit),
  )

  let suggestionHeight = 0
  const visibleSuggestions = state.suggestionsVisible ? state.suggestions.slice(0, portrait ? 4 : 5) : []
  if (visibleSuggestions.length) suggestionHeight = (visibleSuggestions.length + 1) * lineHeight
  const outputTop = terminalY + headerHeight + Math.round(12 * unit)
  const outputBottom = terminalY + terminalHeight - inputHeight - suggestionHeight - Math.round(8 * unit)
  const outputHeight = Math.max(lineHeight, outputBottom - outputTop)

  // Low-contrast raster lines make the panel read as an active terminal surface.
  context.fillStyle = 'rgba(238,232,220,0.018)'
  for (let y = outputTop; y < outputBottom; y += Math.max(3, Math.round(4 * unit))) {
    context.fillRect(terminalX + 5 * unit, y, terminalWidth - 10 * unit, Math.max(1, unit * 0.55))
  }

  context.font = monoFont(bodySize)
  const wrapped = state.lines.flatMap((line) => wrapText(
    context,
    line.text,
    innerWidth - Math.round(24 * unit),
  ).map((text, index) => ({ ...line, text, prefix: index ? ' ' : linePrefix(line.type) })))
  const maxLines = Math.max(1, Math.floor(outputHeight / lineHeight))
  const end = Math.max(0, wrapped.length - state.scrollOffset)
  const start = Math.max(0, end - maxLines)
  wrapped.slice(start, end).forEach((line, index) => {
    const y = outputTop + (index + 1) * lineHeight
    drawText(context, line.prefix, innerX, y, line.type === 'error' ? PALETTE.signalLight : PALETTE.dim, bodySize)
    drawText(context, line.text, innerX + 43 * unit, y, lineColor(line.type), bodySize, line.type === 'error' ? 700 : 400)
  })

  if (state.scrollOffset) {
    context.textAlign = 'right'
    drawText(context, `↑ ${state.scrollOffset} EARLIER`, terminalX + terminalWidth - 18 * unit, outputTop, PALETTE.dim, smallSize)
    context.textAlign = 'left'
  }

  if (visibleSuggestions.length) {
    const suggestionsY = terminalY + terminalHeight - inputHeight - suggestionHeight
    context.fillStyle = 'rgba(17,19,20,0.98)'
    context.fillRect(terminalX + 3 * unit, suggestionsY, terminalWidth - 3 * unit, suggestionHeight)
    visibleSuggestions.forEach((suggestion, index) => {
      const y = suggestionsY + index * lineHeight
      if (index === state.selectedSuggestion) {
        context.fillStyle = 'rgba(168,77,63,0.3)'
        context.fillRect(terminalX + 3 * unit, y, terminalWidth - 3 * unit, lineHeight)
      }
      drawText(context, suggestion.cmd, innerX, y + lineHeight * 0.72,
        index === state.selectedSuggestion ? PALETTE.ivory : PALETTE.paper, bodySize, 700)
      if (!portrait) {
        drawText(context, suggestion.desc, innerX + Math.round(150 * unit), y + lineHeight * 0.72, PALETTE.muted, bodySize)
      }
    })
  drawText(context, '↑↓ MOVE   TAB COMPLETE   ^R HISTORY   ESC CLOSE', innerX,
      suggestionsY + suggestionHeight - lineHeight * 0.28, PALETTE.dim, smallSize)
  }

  const inputY = terminalY + terminalHeight - inputHeight
  context.fillStyle = 'rgba(168,77,63,0.065)'
  context.fillRect(terminalX + 5 * unit, inputY, terminalWidth - 10 * unit, inputHeight - 5 * unit)
  context.beginPath()
  context.moveTo(terminalX, inputY)
  context.lineTo(terminalX + terminalWidth, inputY)
  context.strokeStyle = PALETTE.faint
  context.stroke()
  drawText(context, state.prompt, innerX, inputY + (portrait ? 45 : 35) * unit, PALETTE.signalLight, bodySize, 700)
  const promptWidth = context.measureText(state.prompt).width
  const inputX = innerX + promptWidth + 11 * unit
  const inputWidth = Math.max(20 * unit, innerWidth - promptWidth - 18 * unit)
  const safeCursor = Math.max(0, Math.min(state.input.length, state.cursor))
  let visibleStart = 0
  while (visibleStart < safeCursor
    && context.measureText(state.input.slice(visibleStart, safeCursor)).width > inputWidth - 14 * unit) {
    visibleStart += 1
  }
  let visibleEnd = state.input.length
  while (visibleEnd > safeCursor
    && context.measureText(state.input.slice(visibleStart, visibleEnd)).width > inputWidth) {
    visibleEnd -= 1
  }
  const visibleInput = state.input.slice(visibleStart, visibleEnd)
  context.save()
  context.beginPath()
  context.rect(inputX, inputY + 8 * unit, inputWidth, inputHeight - 14 * unit)
  context.clip()
  drawText(context, visibleInput, inputX,
    inputY + (portrait ? 45 : 35) * unit, PALETTE.ivory, bodySize)
  if (Math.floor(elapsed * 2) % 2 === 0 && !state.busy) {
    const cursorOffset = context.measureText(state.input.slice(visibleStart, safeCursor)).width
    const cursorCharacter = state.input[safeCursor] ?? ' '
    const cursorWidth = Math.max(7 * unit, context.measureText(cursorCharacter).width)
    context.fillStyle = PALETTE.signalLight
    context.fillRect(inputX + cursorOffset,
      inputY + (portrait ? 22 : 18) * unit, cursorWidth, (portrait ? 28 : 20) * unit)
    if (cursorCharacter !== ' ') {
      drawText(context, cursorCharacter, inputX + cursorOffset,
        inputY + (portrait ? 45 : 35) * unit, PALETTE.void, bodySize, 700)
    }
  }
  context.restore()
  if (state.busy) {
    context.textAlign = 'right'
    drawText(context, `${['◜', '◝', '◞', '◟'][Math.floor(elapsed * 8) % 4]} THINKING`,
      terminalX + terminalWidth - 18 * unit, inputY + (portrait ? 45 : 35) * unit, PALETTE.signalLight, smallSize)
    context.textAlign = 'left'
  } else if (state.speaking) {
    const bars = Array.from({ length: 7 }, (_, index) => 3 + Math.abs(Math.sin(elapsed * 5 + index)) * 10)
    bars.forEach((bar, index) => {
      context.fillStyle = PALETTE.signalLight
      context.fillRect(terminalX + terminalWidth - (18 + index * 7) * unit,
        inputY + ((portrait ? 39 : 29) - bar / 2) * unit, 2 * unit, bar * unit)
    })
  }
  context.textAlign = 'right'
  drawText(context, `TTY CANON  //  HIST ${String(state.historyDepth).padStart(2, '0')}`,
    terminalX + terminalWidth - 18 * unit, inputY - 9 * unit, PALETTE.dim, smallSize, 600)
  context.textAlign = 'left'
  context.restore()
  } else {
    const reset = cameraResetGeometry(width, height)
    context.textAlign = 'left'
    drawText(context, portrait ? 'DRAG ROTATE  //  PINCH ZOOM' : 'DRAG ROTATE  //  WHEEL ZOOM  //  CLICK AN AGENT TO CONNECT',
      margin, reset.y + reset.height * 0.68, PALETTE.dim, smallSize, 600)
    context.fillStyle = 'rgba(8,9,10,0.78)'
    context.fillRect(reset.x, reset.y, reset.width, reset.height)
    context.strokeStyle = state.worldViewAligned ? 'rgba(168,77,63,0.72)' : PALETTE.faint
    context.strokeRect(reset.x, reset.y, reset.width, reset.height)
    context.textAlign = 'center'
    drawText(context, 'RESET VIEW', reset.x + reset.width / 2,
      reset.y + reset.height * 0.68, state.worldViewAligned ? PALETTE.paper : PALETTE.signalLight, smallSize, 700)
    context.textAlign = 'left'
  }

}
