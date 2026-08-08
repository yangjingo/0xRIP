import { desc } from 'drizzle-orm'
import { db, eq } from '../db/client'
import { dreams, memories, type graves } from '../db/schema'
import { generateHexId } from '../runtime/ids'
import { runMmxJson } from './mmx'

type GraveRow = typeof graves.$inferSelect

function dreamView(dream: typeof dreams.$inferSelect) {
  return {
    id: dream.id,
    prompt: dream.prompt,
    videoUrl: dream.video_url,
    status: dream.status,
    createdAt: dream.created_at?.toISOString() ?? null,
  }
}

export async function createDream(grave: GraveRow) {
  const rows = await db.select().from(memories).where(eq(memories.grave_id, grave.id))
    .orderBy(desc(memories.created_at)).limit(20).all()
  const fragments = rows.flatMap((memory) => {
    const fragment = memory.content.split(/\s+/).slice(0, 15).join(' ')
    return fragment ? [fragment] : []
  })
  if (grave.photos_json) {
    try {
      const photos = JSON.parse(grave.photos_json) as Array<{ description?: string }>
      for (const photo of photos) if (photo.description) fragments.push(photo.description.split(/\s+/).slice(0, 15).join(' '))
    } catch { /* Ignore legacy malformed photo metadata. */ }
  }

  const sample = fragments.sort(() => Math.random() - 0.5).slice(0, 4)
  const prompt = [
    'Surreal dreamscape, ethereal, dark ambient, monochrome, digital afterlife aesthetic, slow camera drift through fog, particles, liminal space',
    `${grave.name}'s dream. ${grave.epitaph}`,
    sample.length ? `Fragments of memory: ${sample.join('; ')}` : 'A blank dream, waiting for memories to fill it.',
    'Mood: melancholy longing, quiet peace, digital soul dissolving into static then reforming',
  ].join('\n')

  const result = await runMmxJson<{ task_id?: string; taskId?: string }>(
    ['video', 'generate', '--prompt', prompt, '--async'], { timeout: 60_000 },
  )
  const taskId = result.task_id ?? result.taskId ?? ''
  const dreamId = generateHexId()
  await db.insert(dreams).values({
    id: dreamId, grave_id: grave.id, prompt, video_task_id: taskId || null,
    status: taskId ? 'generating' : 'failed',
    memory_sources: JSON.stringify(rows.slice(0, 5).map(({ id }) => id)),
  })
  return { dream_id: dreamId, task_id: taskId, status: 'generating', prompt }
}

export async function listDreams(graveId: string) {
  const rows = await db.select().from(dreams).where(eq(dreams.grave_id, graveId))
    .orderBy(desc(dreams.created_at)).all()
  return rows.map(dreamView)
}

export async function getDream(graveId: string, dreamId: string) {
  const row = await db.select().from(dreams).where(eq(dreams.id, dreamId)).all()
  const dream = row[0]
  if (!dream || dream.grave_id !== graveId) return null

  if (dream.status === 'generating' && dream.video_task_id) {
    try {
      const task = await runMmxJson<{ status?: string; video_url?: string; url?: string }>(
        ['video', 'task', 'get', '--task-id', dream.video_task_id, '--output', 'json'], { timeout: 15_000 },
      )
      const status = task.status ?? 'processing'
      if (status === 'completed' || status === 'succeeded') {
        const url = task.video_url ?? task.url ?? ''
        await db.update(dreams).set({ status: 'completed', video_url: url }).where(eq(dreams.id, dreamId))
        return { ...dreamView(dream), videoUrl: url, status: 'completed' }
      }
      if (status === 'failed') {
        await db.update(dreams).set({ status: 'failed' }).where(eq(dreams.id, dreamId))
        return { ...dreamView(dream), status: 'failed' }
      }
    } catch { /* Polling failure leaves the dream pending. */ }
  }
  return dreamView(dream)
}
