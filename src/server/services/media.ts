import type { graves } from '../db/schema'

type GraveRow = typeof graves.$inferSelect

export class FeatureUnavailableError extends Error {
  readonly status = 503

  constructor(public readonly feature: string) {
    super(`${feature} is not configured. 0xRIP currently runs a Pi text agent and local memory only.`)
    this.name = 'FeatureUnavailableError'
  }
}

function unavailable(feature: string): never {
  throw new FeatureUnavailableError(feature)
}

export function startBurialMedia(
  _grave: GraveRow,
  _options: { requiem?: boolean; memorialImage?: boolean },
) {
  // Media generation is intentionally not part of the core runtime.
}

export async function listVoices(): Promise<unknown[]> {
  return []
}

export async function generateRequiem(
  _grave: Pick<GraveRow, 'id' | 'name' | 'epitaph'>,
): Promise<{ audio_url: string }> {
  return unavailable('Requiem generation')
}

export async function generateImage(_prompt: string, _aspectRatio?: string): Promise<unknown> {
  return unavailable('Image generation')
}

export async function generateSpeech(_text: string, _voice?: string): Promise<{ audio_url?: string }> {
  return unavailable('Speech generation')
}

export async function generateVideo(_prompt: string): Promise<unknown> {
  return unavailable('Video generation')
}

export async function getVideoTask(_taskId: string): Promise<unknown> {
  return unavailable('Video generation')
}
