import Database from 'bun:sqlite';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { eq, and, isNull } from 'drizzle-orm';
import * as schema from './schema';
import { mkdirSync } from 'node:fs';
import { DB_PATH, RIP_DIR } from '../runtime/paths';
import { migrate } from './migrations';

// ── Connection ──────────────────────────────────────────────

mkdirSync(RIP_DIR, { recursive: true });

export const sqlite = new Database(DB_PATH, { create: true });

// Enable WAL mode for better concurrent read performance.
sqlite.exec('PRAGMA journal_mode = WAL;');
sqlite.exec('PRAGMA foreign_keys = ON;');

export const db = drizzle(sqlite, { schema });
migrate(sqlite);

// ── Re-export query helpers for convenience ─────────────────

export { eq, and, isNull };
