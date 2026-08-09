/** Versioned semantic memory owned by the evolving Pi agent. */

import { and, desc } from 'drizzle-orm'
import { db, eq } from '../../db/client'
import { agentMemories } from '../../db/schema'
import { generateHexId } from '../../runtime/ids'

export interface MemoryRevision {
  key: string
  content: string
  confidence?: number
}

function normalizeKey(value: string) {
  return value.trim().toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function normalizeRevision(revision: MemoryRevision) {
  const key = normalizeKey(revision.key)
  const content = revision.content.trim().slice(0, 1_000)
  const confidence = Math.min(1, Math.max(0, revision.confidence ?? 0.7))
  if (!key || !content) throw new Error('Memory key and content are required')
  return { key, content, confidence }
}

export async function evolveMemory(graveId: string, revision: MemoryRevision) {
  const next = normalizeRevision(revision)
  const existing = (await db.select().from(agentMemories).where(and(
    eq(agentMemories.grave_id, graveId),
    eq(agentMemories.memory_key, next.key),
  )).limit(1).all())[0]

  if (existing) {
    const version = existing.version + 1
    const updatedAt = new Date()
    await db.update(agentMemories).set({
      content: next.content,
      confidence: next.confidence,
      version,
      updated_at: updatedAt,
    }).where(eq(agentMemories.id, existing.id))
    return { id: existing.id, ...next, version, updatedAt }
  }

  const id = generateHexId()
  const updatedAt = new Date()
  await db.insert(agentMemories).values({
    id,
    grave_id: graveId,
    memory_key: next.key,
    content: next.content,
    confidence: next.confidence,
    version: 1,
    updated_at: updatedAt,
  })
  return { id, ...next, version: 1, updatedAt }
}

export async function listEvolvingMemories(graveId: string, limit = 24) {
  return db.select({
    id: agentMemories.id,
    key: agentMemories.memory_key,
    content: agentMemories.content,
    confidence: agentMemories.confidence,
    version: agentMemories.version,
    updatedAt: agentMemories.updated_at,
  }).from(agentMemories)
    .where(eq(agentMemories.grave_id, graveId))
    .orderBy(desc(agentMemories.updated_at))
    .limit(limit)
    .all()
}
