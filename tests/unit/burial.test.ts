import { describe, expect, test } from 'bun:test'
import { BURIAL_STEPS, toBurialRequest } from '../../src/client/features/burial/model'

describe('burial ritual model', () => {
  test('keeps the eight ritual steps in order', () => {
    expect(BURIAL_STEPS).toEqual(['name', 'epitaph', 'date', 'photo', 'voice', 'requiem', 'memorial', 'confirm'])
  })

  test('converts ritual answers into the API request', () => {
    expect(toBurialRequest({
      name: 'Ada', epitaph: 'Still computing', date: '2024-01-01',
      voice_id: 'calm', requiem: 'yes', memorial: 'n',
    })).toEqual({
      name: 'Ada', epitaph: 'Still computing', date: '2024-01-01', voice_id: 'calm',
      generate_requiem: true, generate_memorial_image: false,
    })
  })
})
