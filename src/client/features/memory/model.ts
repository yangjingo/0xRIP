export const PHOTO_MEMORY_DURATION = 7.2

export type PhotoMemoryPhase = 'materialize' | 'orbit' | 'seal' | 'complete'

export interface PhotoMemoryFrame {
  phase: PhotoMemoryPhase
  progress: number
  reveal: number
  cardScale: number
  cardOpacity: number
  orbitOpacity: number
  fragmentRadius: number
  collapse: number
  groundPulse: number
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

function smoothstep(start: number, end: number, value: number) {
  const progress = clamp01((value - start) / Math.max(0.0001, end - start))
  return progress * progress * (3 - 2 * progress)
}

function easeOutBack(value: number) {
  const progress = clamp01(value) - 1
  const overshoot = 1.70158
  return 1 + (overshoot + 1) * progress ** 3 + overshoot * progress ** 2
}

export function photoMemoryFrame(elapsed: number): PhotoMemoryFrame {
  const progress = clamp01(elapsed / PHOTO_MEMORY_DURATION)
  const intake = smoothstep(0, 0.24, progress)
  const collapse = smoothstep(0.73, 0.98, progress)
  const reveal = smoothstep(0.03, 0.29, progress)
  const cardScale = Math.max(0, (0.12 + easeOutBack(intake) * 0.88) * (1 - collapse))
  const cardOpacity = smoothstep(0, 0.08, progress) * (1 - collapse)
  const orbitOpacity = smoothstep(0.08, 0.24, progress) * (1 - collapse)
  const fragmentRadius = (4.8 - intake * 2.35) * (1 - collapse)
  const pulseProgress = smoothstep(0.76, 1, progress)

  return {
    phase: progress >= 1 ? 'complete' : progress >= 0.73 ? 'seal' : progress >= 0.24 ? 'orbit' : 'materialize',
    progress,
    reveal,
    cardScale,
    cardOpacity,
    orbitOpacity,
    fragmentRadius,
    collapse,
    groundPulse: Math.sin(pulseProgress * Math.PI) * (progress >= 0.73 ? 1 : 0),
  }
}

export function isPhotoFile(file: Pick<File, 'type'>) {
  return file.type.startsWith('image/')
}
