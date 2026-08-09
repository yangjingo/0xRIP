import { describe, expect, test } from 'bun:test'
import { graveWorldPosition, shrinePosition } from '../../src/client/components/canvas/world-layout'
import type { Grave } from '../../src/shared/contracts'

const graves: Grave[] = [
  { id: '0xA', name: 'A', epitaph: 'A', date: '2026-01-01', position: [99, 99, 99] },
  { id: '0xB', name: 'B', epitaph: 'B', date: '2026-01-02', position: [-99, -99, -99] },
]

describe('isometric memorial layout', () => {
  test('maps stored graves onto deterministic monument shrines', () => {
    expect(graveWorldPosition(graves, '0xA')).toEqual(shrinePosition(0))
    expect(graveWorldPosition(graves, '0xB')).toEqual(shrinePosition(1))
    expect(graveWorldPosition(graves, '0xMISSING')).toBeNull()
  })

  test('keeps agent shrines spatially distinct as the graveyard grows', () => {
    const positions = Array.from({ length: 12 }, (_, index) => shrinePosition(index).join(','))
    expect(new Set(positions).size).toBe(positions.length)
  })
})
