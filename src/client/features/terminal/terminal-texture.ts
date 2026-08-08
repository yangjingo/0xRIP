import type { RitualStage, TerminalLine, TerminalMode } from './model'
import type { TerminalSuggestion } from './suggestions'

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
  signal: 'STABLE' | 'SEVERED'
  ritualStage: RitualStage
  suggestions: TerminalSuggestion[]
  selectedSuggestion: number
  suggestionsVisible: boolean
}

const PALETTE = {
  white: '#f4f4f0',
  bright: '#d7d7d2',
  mid: '#81817c',
  dim: '#484844',
  faint: '#272724',
  black: '#030303',
}

function font(size: number, weight = 400) {
  return `${weight} ${size}px "Cascadia Code", "JetBrains Mono", Consolas, monospace`
}

function drawText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  size: number,
  weight = 400,
) {
  context.fillStyle = color
  context.font = font(size, weight)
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
  if (type === 'ghost') return PALETTE.white
  if (type === 'input') return PALETTE.bright
  if (type === 'error') return PALETTE.white
  if (type === 'system') return PALETTE.mid
  return PALETTE.bright
}

function linePrefix(type: TerminalLine['type']) {
  if (type === 'ghost') return '◇'
  if (type === 'input') return '▸'
  if (type === 'error') return '×'
  if (type === 'system') return '·'
  return ' '
}

export function renderTerminalTexture(
  canvas: HTMLCanvasElement,
  state: TerminalTextureState,
  elapsed: number,
) {
  const context = canvas.getContext('2d')
  if (!context) return
  const { width, height } = canvas
  const portrait = height > width
  const margin = Math.round(width * (portrait ? 0.055 : 0.042))
  const unit = Math.max(1, width / (portrait ? 720 : 1280))
  const bodySize = Math.round(15 * unit)
  const smallSize = Math.round(10 * unit)
  const lineHeight = Math.round(24 * unit)

  context.clearRect(0, 0, width, height)

  // Glass, scan, and vignette are drawn into the texture, so the visible UI
  // remains one WebGL surface rather than DOM overlays.
  const vignette = context.createRadialGradient(
    width / 2, height * 0.46, width * 0.04,
    width / 2, height * 0.46, Math.max(width, height) * 0.72,
  )
  vignette.addColorStop(0, 'rgba(0,0,0,0)')
  vignette.addColorStop(1, 'rgba(0,0,0,0.56)')
  context.fillStyle = vignette
  context.fillRect(0, 0, width, height)
  context.fillStyle = 'rgba(255,255,255,0.018)'
  for (let y = 0; y < height; y += Math.max(4, Math.round(5 * unit))) {
    context.fillRect(0, y, width, Math.max(1, Math.round(unit)))
  }

  context.strokeStyle = PALETTE.dim
  context.lineWidth = Math.max(1, unit)
  const cornerLength = Math.round(28 * unit)
  drawCorner(context, margin / 2, margin / 2, 1, 1, cornerLength)
  drawCorner(context, width - margin / 2, margin / 2, -1, 1, cornerLength)
  drawCorner(context, margin / 2, height - margin / 2, 1, -1, cornerLength)
  drawCorner(context, width - margin / 2, height - margin / 2, -1, -1, cornerLength)

  context.save()
  context.translate(margin + 13 * unit, margin + 13 * unit)
  context.rotate(Math.PI / 4)
  context.strokeStyle = PALETTE.dim
  context.strokeRect(-11 * unit, -11 * unit, 22 * unit, 22 * unit)
  context.restore()
  drawText(context, '0xRIP', margin + 44 * unit, margin + 12 * unit, PALETTE.white, Math.round(25 * unit), 700)
  drawText(context, 'DIGITAL GRAVEYARD / WEBGL SIGNAL', margin + 44 * unit, margin + 31 * unit, PALETTE.mid, smallSize)

  context.textAlign = 'right'
  drawText(context, `SIGNAL / ${state.signal}`, width - margin, margin + 10 * unit, state.signal === 'STABLE' ? PALETTE.mid : PALETTE.white, smallSize)
  drawText(context, state.selectedGraveId ?? 'NO SOUL SELECTED', width - margin, margin + 29 * unit, PALETTE.bright, smallSize)
  context.textAlign = 'left'

  const terminalX = margin
  const terminalY = Math.round(height * (portrait ? 0.115 : 0.16))
  const terminalWidth = width - margin * 2
  const terminalHeight = Math.round(height * (portrait ? 0.76 : 0.67))
  const headerHeight = Math.round(48 * unit)
  const inputHeight = Math.round(54 * unit)
  const innerX = terminalX + Math.round(22 * unit)
  const innerWidth = terminalWidth - Math.round(44 * unit)

  context.fillStyle = 'rgba(2,2,2,0.9)'
  context.fillRect(terminalX, terminalY, terminalWidth, terminalHeight)
  context.strokeStyle = state.mode === 'cmd' ? PALETTE.dim : PALETTE.mid
  context.lineWidth = Math.max(1, Math.round(unit))
  context.strokeRect(terminalX, terminalY, terminalWidth, terminalHeight)
  context.fillStyle = 'rgba(255,255,255,0.022)'
  context.fillRect(terminalX, terminalY, terminalWidth, headerHeight)
  context.beginPath()
  context.moveTo(terminalX, terminalY + headerHeight)
  context.lineTo(terminalX + terminalWidth, terminalY + headerHeight)
  context.strokeStyle = PALETTE.faint
  context.stroke()

  drawText(context, state.header, innerX, terminalY + 29 * unit, PALETTE.mid, smallSize, 700)
  context.textAlign = 'right'
  drawText(context, state.hint, terminalX + terminalWidth - 22 * unit, terminalY + 29 * unit, PALETTE.dim, smallSize)
  context.textAlign = 'left'

  let suggestionHeight = 0
  const visibleSuggestions = state.suggestionsVisible ? state.suggestions.slice(0, portrait ? 4 : 6) : []
  if (visibleSuggestions.length) suggestionHeight = (visibleSuggestions.length + 1) * lineHeight
  const outputTop = terminalY + headerHeight + Math.round(18 * unit)
  const outputBottom = terminalY + terminalHeight - inputHeight - suggestionHeight - Math.round(12 * unit)
  const outputHeight = Math.max(lineHeight, outputBottom - outputTop)

  context.font = font(bodySize)
  const wrapped = state.lines.flatMap((line) => wrapText(
    context,
    line.text,
    innerWidth - Math.round(28 * unit),
  ).map((text, index) => ({ ...line, text, prefix: index ? ' ' : linePrefix(line.type) })))
  const maxLines = Math.max(1, Math.floor(outputHeight / lineHeight))
  const end = Math.max(0, wrapped.length - state.scrollOffset)
  const start = Math.max(0, end - maxLines)
  wrapped.slice(start, end).forEach((line, index) => {
    const y = outputTop + (index + 1) * lineHeight
    drawText(context, line.prefix, innerX, y, line.type === 'error' ? PALETTE.white : PALETTE.dim, bodySize)
    drawText(context, line.text, innerX + 27 * unit, y, lineColor(line.type), bodySize, line.type === 'error' ? 700 : 400)
  })

  if (state.scrollOffset) {
    context.textAlign = 'right'
    drawText(context, `↑ ${state.scrollOffset} older lines`, terminalX + terminalWidth - 22 * unit, outputTop, PALETTE.dim, smallSize)
    context.textAlign = 'left'
  }

  if (visibleSuggestions.length) {
    const suggestionsY = terminalY + terminalHeight - inputHeight - suggestionHeight
    context.fillStyle = 'rgba(12,12,12,0.98)'
    context.fillRect(terminalX + 12 * unit, suggestionsY, terminalWidth - 24 * unit, suggestionHeight)
    visibleSuggestions.forEach((suggestion, index) => {
      const y = suggestionsY + index * lineHeight
      if (index === state.selectedSuggestion) {
        context.fillStyle = PALETTE.faint
        context.fillRect(terminalX + 12 * unit, y, terminalWidth - 24 * unit, lineHeight)
      }
      drawText(context, suggestion.cmd, innerX, y + lineHeight * 0.72, index === state.selectedSuggestion ? PALETTE.white : PALETTE.bright, bodySize, 700)
      drawText(context, suggestion.desc, innerX + Math.round(190 * unit), y + lineHeight * 0.72, PALETTE.mid, bodySize)
    })
    drawText(context, '↑↓ NAVIGATE   ↵ SELECT   TAB COMPLETE   ESC CLOSE', innerX, suggestionsY + suggestionHeight - lineHeight * 0.28, PALETTE.dim, smallSize)
  }

  const inputY = terminalY + terminalHeight - inputHeight
  context.beginPath()
  context.moveTo(terminalX, inputY)
  context.lineTo(terminalX + terminalWidth, inputY)
  context.strokeStyle = PALETTE.faint
  context.stroke()
  drawText(context, state.prompt, innerX, inputY + 34 * unit, PALETTE.mid, bodySize, 700)
  const promptWidth = context.measureText(state.prompt).width
  drawText(context, state.input, innerX + promptWidth + 13 * unit, inputY + 34 * unit, PALETTE.white, bodySize)
  if (Math.floor(elapsed * 2) % 2 === 0 && !state.busy) {
    const inputWidth = context.measureText(state.input).width
    context.fillStyle = PALETTE.white
    context.fillRect(innerX + promptWidth + inputWidth + 15 * unit, inputY + 18 * unit, Math.max(2, 2 * unit), 21 * unit)
  }
  if (state.busy) {
    context.textAlign = 'right'
    drawText(context, `${['◜', '◝', '◞', '◟'][Math.floor(elapsed * 8) % 4]} THINKING`, terminalX + terminalWidth - 22 * unit, inputY + 34 * unit, PALETTE.mid, smallSize)
    context.textAlign = 'left'
  } else if (state.speaking) {
    context.textAlign = 'right'
    const bars = Array.from({ length: 9 }, (_, index) => 3 + Math.abs(Math.sin(elapsed * 5 + index)) * 11)
    bars.forEach((bar, index) => {
      context.fillStyle = PALETTE.mid
      context.fillRect(terminalX + terminalWidth - (22 + index * 7) * unit, inputY + (29 - bar / 2) * unit, 2 * unit, bar * unit)
    })
    context.textAlign = 'left'
  }

  const stages: RitualStage[] = ['arrive', 'bury', 'summon', 'dream', 'leave']
  const labels = ['ARRIVE', 'BURY', 'SUMMON', 'DREAM', 'LEAVE']
  const footerY = height - margin
  const footerWidth = Math.min(width - margin * 2, Math.round(650 * unit))
  const footerX = (width - footerWidth) / 2
  labels.forEach((label, index) => {
    const x = footerX + (footerWidth / (labels.length - 1)) * index
    const active = stages[index] === state.ritualStage
    context.textAlign = index === 0 ? 'left' : index === labels.length - 1 ? 'right' : 'center'
    drawText(context, `${String(index + 1).padStart(2, '0')} ${label}`, x, footerY, active ? PALETTE.white : PALETTE.dim, smallSize, active ? 700 : 400)
  })
  context.textAlign = 'left'
}
