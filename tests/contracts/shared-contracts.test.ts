import { describe, expect, test } from 'bun:test'
import {
  ChatRequestSchema,
  CreateGraveRequestSchema,
  rowToGrave,
} from '../../src/shared/contracts'

describe('shared API contracts', () => {
  test('rejects empty chat and malformed burial data', () => {
    expect(ChatRequestSchema.safeParse({ message: '   ' }).success).toBe(false)
    expect(CreateGraveRequestSchema.safeParse({ name: '', epitaph: 'x', date: 'today' }).success).toBe(false)
  })

  test('maps storage names to the stable browser shape', () => {
    expect(rowToGrave({
      id: '0xDEADBEEF', name: 'Satoshi', epitaph: 'Genesis', date: '2009-01-03',
      skill_type: 'colleague', position_x: 1, position_y: 2, position_z: 3,
      video_task_id: 'task', video_url: null, voice_id: 'voice', requiem_url: null,
      memorial_image_url: null, photos_json: '[{"url":"memory.jpg","description":"old light"}]',
    })).toEqual({
      id: '0xDEADBEEF', name: 'Satoshi', epitaph: 'Genesis', date: '2009-01-03',
      skillType: 'colleague', position: [1, 2, 3], videoUrl: undefined,
      videoStatus: 'processing', voiceId: 'voice', requiemUrl: undefined,
      memorialImageUrl: undefined, photos: [{ url: 'memory.jpg', description: 'old light' }],
    })
  })
})
