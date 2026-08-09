import { describe, expect, test } from 'bun:test'
import { terminalTextureMetrics } from '../../src/client/features/terminal/terminal-texture'

describe('terminal texture resolution', () => {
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
