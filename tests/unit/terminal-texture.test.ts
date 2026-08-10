import { describe, expect, test } from 'bun:test'
import {
  cameraResetControlAt,
  TERMINAL_RITUAL_TABS,
  TERMINAL_SIZE_CONTROLS,
  terminalRitualTabAt,
  terminalSizeControlAt,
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
    expect(terminalRitualTabAt(1440, 900, 'chat', true, 'docked', 720, 610)).toBe('summon')
    expect(terminalRitualTabAt(720, 1558, 'chat', true, 'docked', 490, 1000)).toBe('dream')
    expect(terminalRitualTabAt(1440, 900, 'chat', false, 'docked', 720, 610)).toBeNull()
    expect(terminalRitualTabAt(1440, 900, 'chat', true, 'docked', 720, 850)).toBeNull()
    expect(terminalRitualTabAt(1440, 900, 'chat', true, 'fullscreen', 720, 120)).toBe('summon')
  })

  test('exposes docked, large, and full-size header controls with stable hit targets', () => {
    expect(TERMINAL_SIZE_CONTROLS.map((control) => control.size)).toEqual([
      'docked', 'expanded', 'fullscreen',
    ])
    expect(terminalSizeControlAt(1440, 900, 'chat', true, 'docked', 1208, 570)).toBe('docked')
    expect(terminalSizeControlAt(1440, 900, 'chat', true, 'docked', 1276, 570)).toBe('expanded')
    expect(terminalSizeControlAt(1440, 900, 'chat', true, 'docked', 1343, 570)).toBe('fullscreen')
    expect(terminalSizeControlAt(720, 1558, 'chat', true, 'docked', 642, 940)).toBe('fullscreen')
    expect(terminalSizeControlAt(1440, 900, 'chat', false, 'docked', 1343, 570)).toBeNull()
  })

  test('keeps the world-view reset reachable only while the terminal is closed', () => {
    expect(cameraResetControlAt(1440, 900, false, 1320, 830)).toBe(true)
    expect(cameraResetControlAt(720, 1558, false, 620, 1490)).toBe(true)
    expect(cameraResetControlAt(1440, 900, true, 1320, 830)).toBe(false)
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
