import { desc } from 'drizzle-orm'
import { db, eq } from '../db/client'
import { graves, memories } from '../db/schema'
import { RIP_DIR } from '../runtime/paths'
import { generateHexId } from '../runtime/ids'
import { getGrave } from './grave'
import { runMmxJson } from './mmx'
import { mkdir } from 'node:fs/promises'
import { extname, join } from 'node:path'

export async function listGraveMemories(graveId: string) {
  const rows = await db.select().from(memories)
    .where(eq(memories.grave_id, graveId)).orderBy(desc(memories.created_at)).all()
  return rows.map((row) => ({
    id: row.id,
    content: row.content,
    sourceType: row.source_type,
    createdAt: row.created_at ? row.created_at.toISOString() : null,
  }))
}

export async function addGravePhoto(graveId: string, photo: File) {
  const grave = await getGrave(graveId)
  if (!grave) return null

  const extension = extname(photo.name).slice(1).toLowerCase() || 'jpg'
  const fileName = `${crypto.randomUUID().replaceAll('-', '')}.${extension}`
  const directory = join(RIP_DIR, graveId, 'photos')
  const filePath = join(directory, fileName)
  await mkdir(directory, { recursive: true })
  await Bun.write(filePath, photo)

  let description = ''
  try {
    const result = await runMmxJson<{ description?: string; caption?: string; text?: string }>(
      ['vision', 'describe', '--image', filePath, '--output', 'json'], { timeout: 30_000 },
    )
    description = result.description ?? result.caption ?? result.text ?? ''
  } catch { /* Photos remain valid when vision is unavailable. */ }

  const memoryId = generateHexId()
  await db.insert(memories).values({
    id: memoryId, grave_id: graveId,
    content: description || `Photo uploaded: ${fileName}`, source_type: 'image',
  })

  let photos: Array<{ url: string; description: string }> = []
  if (grave.photos_json) {
    try { photos = JSON.parse(grave.photos_json) } catch { photos = [] }
  }
  photos.push({ url: filePath, description })
  await db.update(graves).set({ photos_json: JSON.stringify(photos) }).where(eq(graves.id, graveId))

  return { url: filePath, description, memory_id: memoryId }
}

export async function setGraveVoice(graveId: string, voiceId: string) {
  await db.update(graves).set({ voice_id: voiceId }).where(eq(graves.id, graveId))
  return { grave_id: graveId, voice_id: voiceId }
}
