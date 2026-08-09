import type Database from 'bun:sqlite'

const TABLES = [
  `CREATE TABLE IF NOT EXISTS graves (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, epitaph TEXT NOT NULL, date TEXT NOT NULL,
    skill_type TEXT, position_x REAL NOT NULL DEFAULT 0, position_y REAL NOT NULL DEFAULT 5,
    position_z REAL NOT NULL DEFAULT 0, video_task_id TEXT, video_url TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, grave_id TEXT NOT NULL REFERENCES graves(id),
    started_at INTEGER NOT NULL DEFAULT (unixepoch()), ended_at INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS memories (
    id TEXT PRIMARY KEY, grave_id TEXT NOT NULL REFERENCES graves(id),
    session_id TEXT REFERENCES sessions(id), content TEXT NOT NULL,
    source_type TEXT NOT NULL, created_at INTEGER NOT NULL DEFAULT (unixepoch())
  )`,
  `CREATE TABLE IF NOT EXISTS agent_memories (
    id TEXT PRIMARY KEY, grave_id TEXT NOT NULL REFERENCES graves(id),
    memory_key TEXT NOT NULL, content TEXT NOT NULL,
    confidence REAL NOT NULL DEFAULT 0.5, version INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
    UNIQUE(grave_id, memory_key)
  )`,
  `CREATE TABLE IF NOT EXISTS dreams (
    id TEXT PRIMARY KEY, grave_id TEXT NOT NULL REFERENCES graves(id), prompt TEXT NOT NULL,
    video_task_id TEXT, video_url TEXT, status TEXT NOT NULL DEFAULT 'generating',
    memory_sources TEXT, created_at INTEGER NOT NULL DEFAULT (unixepoch())
  )`,
]

const ADDITIVE_MIGRATIONS = [
  'ALTER TABLE graves ADD COLUMN voice_id TEXT',
  'ALTER TABLE graves ADD COLUMN requiem_url TEXT',
  'ALTER TABLE graves ADD COLUMN memorial_image_url TEXT',
  'ALTER TABLE graves ADD COLUMN photos_json TEXT',
]

/** Idempotently opens both new and pre-refactor databases without data resets. */
export function migrate(database: Database) {
  database.transaction(() => {
    for (const statement of TABLES) database.exec(statement)
    for (const statement of ADDITIVE_MIGRATIONS) {
      try { database.exec(statement) } catch { /* The column already exists. */ }
    }
  })()
}
