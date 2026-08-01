import { and, eq, isNull } from '../db/client'
import { db } from '../db/client'
import { sessions } from '../db/schema'
import { enforceMemoryLimit, promoteAll, promoteSession, saveLongTermMemories } from './memory'
import { endSession } from './session'

export async function promoteMemories(graveId: string, sessionId?: string) {
  const items = sessionId
    ? await promoteSession(graveId, sessionId)
    : await promoteAll(graveId)

  if (sessionId) {
    await endSession(graveId, sessionId)
  } else {
    const openSessions = await db.select().from(sessions).where(
      and(eq(sessions.grave_id, graveId), isNull(sessions.ended_at)),
    ).all()
    await Promise.all(openSessions.map((session) => endSession(graveId, session.id)))
  }

  const saved = await saveLongTermMemories(graveId, sessionId ?? null, items)
  await enforceMemoryLimit(graveId)
  return { promoted: saved.length, memory_ids: saved }
}
