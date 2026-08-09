export type SqlExecutor = (statement: string) => Promise<unknown>

const TABLES = [
  `CREATE TABLE IF NOT EXISTS graves (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, epitaph TEXT NOT NULL, date TEXT NOT NULL,
    skill_type TEXT, position_x REAL NOT NULL DEFAULT 0, position_y REAL NOT NULL DEFAULT 5,
    position_z REAL NOT NULL DEFAULT 0, video_task_id TEXT, video_url TEXT,
    voice_id TEXT, requiem_url TEXT, memorial_image_url TEXT, photos_json TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, grave_id TEXT NOT NULL REFERENCES graves(id),
    started_at TIMESTAMPTZ NOT NULL DEFAULT now(), ended_at TIMESTAMPTZ
  )`,
  `CREATE TABLE IF NOT EXISTS memories (
    id TEXT PRIMARY KEY, grave_id TEXT NOT NULL REFERENCES graves(id),
    session_id TEXT REFERENCES sessions(id), content TEXT NOT NULL,
    source_type TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS agent_memories (
    id TEXT PRIMARY KEY, grave_id TEXT NOT NULL REFERENCES graves(id),
    memory_key TEXT NOT NULL, content TEXT NOT NULL,
    confidence REAL NOT NULL DEFAULT 0.5, version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(grave_id, memory_key)
  )`,
  `CREATE TABLE IF NOT EXISTS dreams (
    id TEXT PRIMARY KEY, grave_id TEXT NOT NULL REFERENCES graves(id), prompt TEXT NOT NULL,
    video_task_id TEXT, video_url TEXT, status TEXT NOT NULL DEFAULT 'generating',
    memory_sources TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
]

const ADDITIVE_MIGRATIONS = [
  'ALTER TABLE graves ADD COLUMN IF NOT EXISTS voice_id TEXT',
  'ALTER TABLE graves ADD COLUMN IF NOT EXISTS requiem_url TEXT',
  'ALTER TABLE graves ADD COLUMN IF NOT EXISTS memorial_image_url TEXT',
  'ALTER TABLE graves ADD COLUMN IF NOT EXISTS photos_json TEXT',
]

/** Apply the PostgreSQL schema without resetting existing demo data. */
export async function migrate(execute: SqlExecutor) {
  for (const statement of [...TABLES, ...ADDITIVE_MIGRATIONS]) await execute(statement)
}
