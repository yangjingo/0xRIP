import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { db, eq } from '../db/client'
import { graves } from '../db/schema'
import { RIP_DIR } from '../runtime/paths'
import { parseMmxJson, runMmx, runMmxJson } from './mmx'

type GraveRow = typeof graves.$inferSelect

function requiemLyrics(grave: Pick<GraveRow, 'name' | 'epitaph'>) {
  return `[Intro]\nIn the void of 0xRIP...\n[Verse]\n${grave.name} remains, ${grave.epitaph}.\n[Chorus]\nData souls never die, they just fade away.`
}

export function startBurialMedia(
  grave: GraveRow,
  options: { requiem?: boolean; memorialImage?: boolean },
) {
  const tasks: Promise<void>[] = []
  if (options.requiem) {
    tasks.push((async () => {
      try {
        const audio = await generateRequiem(grave)
        await db.update(graves).set({ requiem_url: audio.audio_url }).where(eq(graves.id, grave.id))
      } catch { /* Background generation is best effort. */ }
    })())
  }
  if (options.memorialImage) {
    tasks.push((async () => {
      try {
        const result = await runMmxJson<{ saved?: string[]; image_urls?: string[]; url?: string }>([
          'image', 'generate', '--prompt',
          `monochrome memorial portrait of ${grave.name}, dark ethereal atmosphere, ASCII terminal aesthetic, black and white`,
          '--aspect-ratio', '1:1', '--output', 'json',
        ], { timeout: 120_000 })
        const url = result.saved?.[0] ?? result.image_urls?.[0] ?? result.url
        if (url) await db.update(graves).set({ memorial_image_url: url }).where(eq(graves.id, grave.id))
      } catch { /* Background generation is best effort. */ }
    })())
  }
  void Promise.all(tasks)
}

export async function listVoices(): Promise<unknown[]> {
  try { return await runMmxJson<unknown[]>(['speech', 'voices'], { timeout: 15_000 }) }
  catch { return [] }
}

export async function generateRequiem(grave: Pick<GraveRow, 'id' | 'name' | 'epitaph'>) {
  await mkdir(RIP_DIR, { recursive: true })
  const outFile = join(RIP_DIR, `requiem_${grave.id}_${Date.now()}.mp3`)
  const raw = await runMmx([
    'music', 'generate', '--prompt', 'ambient, ethereal, cyber graveyard',
    '--lyrics', requiemLyrics(grave), '--out', outFile, '--output', 'json',
  ], { timeout: 120_000 })
  try {
    const result = parseMmxJson<{ saved?: string; url?: string }>(raw, 'music generate')
    return { audio_url: result.saved ?? result.url ?? outFile }
  } catch { return { audio_url: outFile } }
}

export function generateImage(prompt: string, aspectRatio?: string) {
  const args = ['image', 'generate', '--prompt', prompt, '--output', 'json']
  if (aspectRatio) args.push('--aspect-ratio', aspectRatio)
  return runMmx(args, { timeout: 120_000 })
}

export async function generateSpeech(text: string, voice?: string) {
  await mkdir(RIP_DIR, { recursive: true })
  const outFile = join(RIP_DIR, `speech_${Date.now()}.mp3`)
  const args = ['speech', 'synthesize', '--text', text, '--out', outFile, '--output', 'json']
  if (voice) args.push('--voice', voice)
  const raw = await runMmx(args, { timeout: 60_000 })
  try {
    const result = parseMmxJson<{ saved?: string; url?: string }>(raw, 'speech synthesize')
    return { audio_url: result.saved ?? result.url ?? outFile }
  } catch { return { audio_url: outFile } }
}

export function generateVideo(prompt: string) {
  return runMmx(['video', 'generate', '--prompt', prompt, '--async'], { timeout: 30_000 })
}

export function getVideoTask(taskId: string) {
  return runMmx(['video', 'task', 'get', '--task-id', taskId, '--output', 'json'])
}
