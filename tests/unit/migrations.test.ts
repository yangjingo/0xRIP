import { describe, expect, test } from 'bun:test'
import Database from 'bun:sqlite'
import { migrate } from '../../src/server/db/migrations'

describe('database migrations', () => {
  test('opens the pre-refactor schema without resetting existing graves', () => {
    const database = new Database(':memory:')
    database.exec(`CREATE TABLE graves (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, epitaph TEXT NOT NULL, date TEXT NOT NULL,
      skill_type TEXT, position_x REAL NOT NULL DEFAULT 0, position_y REAL NOT NULL DEFAULT 5,
      position_z REAL NOT NULL DEFAULT 0, video_task_id TEXT, video_url TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    )`)
    database.exec("INSERT INTO graves (id, name, epitaph, date) VALUES ('0xLEGACY', 'Legacy', 'Still here', '2020-01-01')")

    migrate(database)

    expect(database.query('SELECT name, voice_id, photos_json FROM graves WHERE id = ?').get('0xLEGACY'))
      .toEqual({ name: 'Legacy', voice_id: null, photos_json: null })
    expect(database.query("SELECT name FROM sqlite_master WHERE type='table' AND name='dreams'").get())
      .toEqual({ name: 'dreams' })
    expect(database.query("SELECT name FROM sqlite_master WHERE type='table' AND name='agent_memories'").get())
      .toEqual({ name: 'agent_memories' })
    database.close()
  })
})
