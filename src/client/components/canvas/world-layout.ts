import type { Grave } from '../../store/store'

export type WorldPosition = [number, number, number]

const SHRINE_POSITIONS: WorldPosition[] = [
  [-7, 2.2, 4],
  [3, 4, -4],
  [-5, 9, -10],
  [7, 2.4, 8],
  [-16, 6.4, -8],
  [10, 9.6, -12],
]

export function shrinePosition(index: number): WorldPosition {
  const position = SHRINE_POSITIONS[index % SHRINE_POSITIONS.length]
  const circuit = Math.floor(index / SHRINE_POSITIONS.length)
  return [position[0] + circuit * 3, position[1], position[2] - circuit * 4]
}

export function graveWorldPosition(graves: Grave[], graveId: string): WorldPosition | null {
  const index = graves.findIndex((grave) => grave.id === graveId)
  return index < 0 ? null : shrinePosition(index)
}
