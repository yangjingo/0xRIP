import { describe, expect, test } from 'bun:test'
import {
  CAMERA_SNAP_THRESHOLD,
  nearestAuthoredView,
  normalizeAngle,
  worldViewReadout,
} from '../../src/client/components/canvas/camera-model'

describe('controlled orthographic world camera', () => {
  test('snaps only near the four authored isometric alignments', () => {
    const near = nearestAuthoredView(Math.PI / 4 + CAMERA_SNAP_THRESHOLD / 2)
    expect(near.aligned).toBe(true)
    expect(near.azimuth).toBeCloseTo(Math.PI / 4)
    expect(nearestAuthoredView(0).aligned).toBe(false)
  })

  test('normalizes rotations and exposes a stable HUD readout', () => {
    expect(normalizeAngle(Math.PI * 3)).toBeCloseTo(-Math.PI)
    expect(worldViewReadout(-Math.PI / 4, 60, 30)).toEqual({
      azimuth: 315, zoom: 2, aligned: true,
    })
  })
})
