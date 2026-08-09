import { describe, expect, test } from 'bun:test'
import { PHOTO_MEMORY_DURATION, isPhotoFile, photoMemoryFrame } from '../../src/client/features/memory/model'

describe('photo memory ritual', () => {
  test('moves through materialize, orbit, seal, and complete phases', () => {
    expect(photoMemoryFrame(0).phase).toBe('materialize')
    expect(photoMemoryFrame(PHOTO_MEMORY_DURATION * 0.4).phase).toBe('orbit')
    expect(photoMemoryFrame(PHOTO_MEMORY_DURATION * 0.8).phase).toBe('seal')
    expect(photoMemoryFrame(PHOTO_MEMORY_DURATION).phase).toBe('complete')
  })

  test('reveals the photograph before collapsing it into memory', () => {
    const start = photoMemoryFrame(0)
    const visible = photoMemoryFrame(PHOTO_MEMORY_DURATION * 0.5)
    const seal = photoMemoryFrame(PHOTO_MEMORY_DURATION * 0.9)

    expect(start.reveal).toBe(0)
    expect(visible.reveal).toBe(1)
    expect(visible.cardScale).toBeGreaterThan(0.9)
    expect(seal.collapse).toBeGreaterThan(0.5)
    expect(seal.cardScale).toBeLessThan(visible.cardScale)
    expect(seal.groundPulse).toBeGreaterThan(0)
  })

  test('accepts only browser image files', () => {
    expect(isPhotoFile({ type: 'image/png' })).toBe(true)
    expect(isPhotoFile({ type: 'image/jpeg' })).toBe(true)
    expect(isPhotoFile({ type: 'application/pdf' })).toBe(false)
  })
})
