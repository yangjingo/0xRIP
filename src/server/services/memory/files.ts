/** Filesystem ownership for profiles, short-term exchanges, and memory indexes. */

import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { generateHexId } from '../../runtime/ids'
import { RIP_DIR } from '../../runtime/paths'

export interface MemoryIndexEntry {
  content: string
  createdAt: Date | null
}

function graveDir(graveId: string) {
  return join(RIP_DIR, graveId)
}

async function ensureGraveDir(graveId: string) {
  const directory = graveDir(graveId)
  await mkdir(join(directory, 'sessions'), { recursive: true })
  return directory
}

async function ensureSessionDir(graveId: string, sessionId: string) {
  const directory = join(RIP_DIR, graveId, 'sessions', sessionId)
  await mkdir(join(directory, 'memories'), { recursive: true })
  return directory
}

function sessionMemoriesDir(graveId: string, sessionId: string) {
  return join(RIP_DIR, graveId, 'sessions', sessionId, 'memories')
}

export async function readProfile(graveId: string): Promise<string> {
  try {
    return await readFile(join(graveDir(graveId), 'profile.md'), 'utf-8')
  } catch {
    return ''
  }
}

export async function writeProfile(graveId: string, content: string): Promise<void> {
  const directory = await ensureGraveDir(graveId)
  await writeFile(join(directory, 'profile.md'), content, 'utf-8')
}

export async function addMemory(
  graveId: string,
  sessionId: string,
  content: string,
): Promise<string> {
  const memoryId = generateHexId()
  const directory = await ensureSessionDir(graveId, sessionId)
  await writeFile(join(directory, 'memories', `${memoryId}.md`), content, 'utf-8')
  return memoryId
}

export async function readGraveShortTerm(graveId: string): Promise<string> {
  const sessionsDirectory = join(RIP_DIR, graveId, 'sessions')
  let entries: string[]
  try {
    entries = await readdir(sessionsDirectory)
  } catch {
    return ''
  }

  const parts: string[] = []
  for (const entry of [...entries].sort()) {
    const memoriesDirectory = join(sessionsDirectory, entry, 'memories')
    let files: string[]
    try {
      files = await readdir(memoriesDirectory)
    } catch {
      continue
    }

    const markdownFiles = files.filter((file) => file.endsWith('.md')).sort()
    if (!markdownFiles.length) continue
    const contents = await Promise.all(markdownFiles.map((file) => (
      readFile(join(memoriesDirectory, file), 'utf-8')
    )))
    parts.push(`[session ${entry}]\n${contents.join('\n')}`)
  }
  return parts.join('\n\n')
}

async function collectSessionMemories(graveId: string, sessionId: string) {
  const directory = sessionMemoriesDir(graveId, sessionId)
  let files: string[]
  try {
    files = await readdir(directory)
  } catch {
    return []
  }

  const result: Array<{ id: string; content: string }> = []
  for (const file of files.filter((entry) => entry.endsWith('.md')).sort()) {
    const path = join(directory, file)
    result.push({ id: file.replace(/\.md$/, ''), content: await readFile(path, 'utf-8') })
    await unlink(path)
  }
  return result
}

export async function promoteSession(graveId: string, sessionId: string) {
  const memories = await collectSessionMemories(graveId, sessionId)
  await closeSessionFs(graveId, sessionId)
  return memories
}

export async function promoteAll(graveId: string) {
  const sessionsDirectory = join(RIP_DIR, graveId, 'sessions')
  let entries: string[]
  try {
    entries = await readdir(sessionsDirectory)
  } catch {
    return []
  }

  const memories: Array<{ id: string; content: string }> = []
  for (const sessionId of [...entries].sort()) {
    memories.push(...await collectSessionMemories(graveId, sessionId))
    await closeSessionFs(graveId, sessionId)
  }
  return memories
}

export async function closeSessionFs(graveId: string, sessionId: string): Promise<void> {
  const directory = await ensureSessionDir(graveId, sessionId)
  const path = join(directory, 'session.md')
  let existing = ''
  try {
    existing = await readFile(path, 'utf-8')
  } catch {
    // A session summary is optional until the first close or summary request.
  }
  await writeFile(path, `${existing}\n\n--- session closed ${new Date().toISOString()} ---\n`, 'utf-8')
}

export async function generateSessionSummary(graveId: string, sessionId: string): Promise<string> {
  const sessionBlock = extractSessionBlock(await readGraveShortTerm(graveId), sessionId)
  if (!sessionBlock) return `Session ${sessionId} — no exchanges recorded.`

  const lines = sessionBlock.split('\n').filter(Boolean)
  const visitorCount = lines.filter((line) => line.startsWith('Visitor:')).length
  const ghostCount = lines.filter((line) => line.startsWith('Ghost:')).length
  const turnCount = Math.min(visitorCount, ghostCount)
  const topics = extractTopics(sessionBlock)
  const summary = `## Session Summary
- Exchanges: ${turnCount}
- Key themes: ${topics.slice(0, 5).join(', ') || 'general conversation'}
- Duration: ${turnCount} turns`

  const directory = await ensureSessionDir(graveId, sessionId)
  const path = join(directory, 'session.md')
  let existing = ''
  try {
    existing = await readFile(path, 'utf-8')
  } catch {
    // The first summary creates the file.
  }
  await writeFile(path, `${existing}\n${summary}`, 'utf-8')
  return summary
}

function extractTopics(text: string): string[] {
  const stopWords = new Set([
    'this', 'that', 'with', 'from', 'have', 'been', 'were', 'they', 'them', 'what',
    'when', 'where', 'which', 'there', 'their', 'about', 'would', 'could', 'should',
  ])
  const frequency = new Map<string, number>()
  for (const word of text.toLowerCase()
    .replace(/visitor:|ghost:|[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 3 && !stopWords.has(word))) {
    frequency.set(word, (frequency.get(word) ?? 0) + 1)
  }
  return [...frequency.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 10)
    .map(([word]) => word)
}

function extractSessionBlock(text: string, sessionId: string) {
  const escaped = sessionId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = text.match(new RegExp(
    `\\[session ${escaped}\\]\\n([\\s\\S]*?)(?=\\n\\[session |$)`,
  ))
  return match ? match[1].trim() : null
}

export async function writeMemoryIndex(graveId: string, entries: MemoryIndexEntry[]) {
  const lines = ['# Long-Term Memory Index', '']
  for (const entry of entries) {
    const date = entry.createdAt?.toISOString().slice(0, 10) ?? 'unknown'
    lines.push(`- [${date}] ${entry.content.slice(0, 80).replace(/\n/g, ' ')}...`)
  }
  await mkdir(graveDir(graveId), { recursive: true })
  await writeFile(join(graveDir(graveId), 'MEMORY.md'), lines.join('\n'), 'utf-8')
}
