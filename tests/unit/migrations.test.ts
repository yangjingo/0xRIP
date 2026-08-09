import { PGlite } from '@electric-sql/pglite'
import { describe, expect, test } from 'bun:test'
import { migrate } from '../../src/server/db/migrations'

describe('database migrations', () => {
  test('opens the pre-refactor PostgreSQL schema without resetting existing graves', async () => {
    const database = await PGlite.create('memory://')
    await database.exec(`CREATE TABLE graves (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, epitaph TEXT NOT NULL, date TEXT NOT NULL,
      skill_type TEXT, position_x REAL NOT NULL DEFAULT 0, position_y REAL NOT NULL DEFAULT 5,
      position_z REAL NOT NULL DEFAULT 0, video_task_id TEXT, video_url TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`)
    await database.exec("INSERT INTO graves (id, name, epitaph, date) VALUES ('0xLEGACY', 'Legacy', 'Still here', '2020-01-01')")

    await migrate((statement) => database.exec(statement))

    const legacy = await database.query<{ name: string; voice_id: string | null; photos_json: string | null }>(
      "SELECT name, voice_id, photos_json FROM graves WHERE id = '0xLEGACY'",
    )
    expect(legacy.rows[0]).toEqual({ name: 'Legacy', voice_id: null, photos_json: null })
    const tables = await database.query<{ table_name: string }>(`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name IN ('dreams', 'agent_memories')
      ORDER BY table_name
    `)
    expect(tables.rows.map(({ table_name }) => table_name)).toEqual(['agent_memories', 'dreams'])
    await database.close()
  })
})
