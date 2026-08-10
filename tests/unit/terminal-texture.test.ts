import { describe, expect, test } from 'bun:test'
import {
  TERMINAL_RITUAL_TABS,
  terminalRitualTabAt,
  terminalTextureMetrics,
} from '../../src/client/features/terminal/terminal-texture'

describe('terminal texture resolution', () => {
  test('keeps the ritual progress ordered inside the terminal tab model', () => {
    expect(TERMINAL_RITUAL_TABS).toEqual([
      { stage: 'arrive', label: 'ARRIVE' },
      { stage: 'bury', label: 'BURY' },
      { stage: 'summon', label: 'SUMMON' },
      { stage: 'dream', label: 'DREAM' },
      { stage: 'leave', label: 'LEAVE' },
    ])
  })

  test('maps desktop and portrait pointer positions to terminal tabs only when open', () => {
    expect(terminalRitualTabAt(1440, 900, 'chat', true, 720, 610)).toBe('summon')
    expect(terminalRitualTabAt(720, 1558, 'chat', true, 490, 985)).toBe('dream')
    expect(terminalRitualTabAt(1440, 900, 'chat', false, 720, 610)).toBeNull()
    expect(terminalRitualTabAt(1440, 900, 'chat', true, 720, 850)).toBeNull()
  })

  test('renders desktop text above CSS-pixel resolution', () => {
    expect(terminalTextureMetrics(1440, 900, 1)).toEqual({
      logicalWidth: 1440,
      logicalHeight: 900,
      pixelRatio: 1.5,
      backingWidth: 2160,
      backingHeight: 1350,
    })
  })

  test('keeps portrait layout sharp without exceeding the texture limit', () => {
    const metrics = terminalTextureMetrics(390, 844, 3)
    expect(metrics.logicalWidth).toBe(720)
    expect(metrics.pixelRatio).toBe(2)
    expect(metrics.backingWidth).toBe(1440)
    expect(metrics.backingHeight).toBeLessThanOrEqual(4096)
  })

  test('caps extreme displays to a safe GPU texture size', () => {
    const metrics = terminalTextureMetrics(7680, 4320, 2)
    expect(metrics.backingWidth).toBe(4096)
    expect(metrics.backingHeight).toBeLessThanOrEqual(4096)
  })
})
