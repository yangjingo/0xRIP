/** SQLite ownership for promoted, long-term memories. */

import { db, eq } from '../../db/client'
import { memories } from '../../db/schema'
import { writeMemoryIndex } from './files'

const MAX_MEMORIES_PER_GRAVE = 500

export async function saveLongTermMemories(
  graveId: string,
  sessionId: string | null,
  items: Array<{ id: string; content: string }>,
): Promise<string[]> {
  const saved: string[] = []
  for (const item of items) {
    await db.insert(memories).values({
      id: item.id,
      grave_id: graveId,
      session_id: sessionId,
      content: item.content,
      source_type: 'promoted',
    })
    saved.push(item.id)
  }

  if (saved.length) await refreshMemoryIndex(graveId)
  return saved
}

async function refreshMemoryIndex(graveId: string) {
  const rows = await db
    .select({ content: memories.content, createdAt: memories.created_at })
    .from(memories)
    .where(eq(memories.grave_id, graveId))
    .all()
  await writeMemoryIndex(graveId, rows)
}

export async function enforceMemoryLimit(graveId: string): Promise<number> {
  const rows = await db
    .select({ id: memories.id })
    .from(memories)
    .where(eq(memories.grave_id, graveId))
    .orderBy(memories.created_at)
    .all()

  if (rows.length <= MAX_MEMORIES_PER_GRAVE) return 0
  const expired = rows.slice(0, rows.length - MAX_MEMORIES_PER_GRAVE)
  for (const row of expired) {
    await db.delete(memories).where(eq(memories.id, row.id))
  }
  return expired.length
}
