import { integer, pgTable, real, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

// ── graves ──────────────────────────────────────────────────

export const graves = pgTable('graves', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  epitaph: text('epitaph').notNull(),
  date: text('date').notNull(),
  skill_type: text('skill_type'),
  position_x: real('position_x').notNull().default(0),
  position_y: real('position_y').notNull().default(5),
  position_z: real('position_z').notNull().default(0),
  video_task_id: text('video_task_id'),
  video_url: text('video_url'),
  voice_id: text('voice_id'),
  requiem_url: text('requiem_url'),
  memorial_image_url: text('memorial_image_url'),
  photos_json: text('photos_json'),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ── sessions ────────────────────────────────────────────────

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  grave_id: text('grave_id').notNull().references(() => graves.id),
  started_at: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  ended_at: timestamp('ended_at', { withTimezone: true }),
});

// ── memories ────────────────────────────────────────────────

export const memories = pgTable('memories', {
  id: text('id').primaryKey(),
  grave_id: text('grave_id').notNull().references(() => graves.id),
  session_id: text('session_id').references(() => sessions.id),
  content: text('content').notNull(),
  source_type: text('source_type').notNull(), // 'promoted' | 'manual' | 'image'
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ── evolving agent memory ──────────────────────────────────

export const agentMemories = pgTable('agent_memories', {
  id: text('id').primaryKey(),
  grave_id: text('grave_id').notNull().references(() => graves.id),
  memory_key: text('memory_key').notNull(),
  content: text('content').notNull(),
  confidence: real('confidence').notNull().default(0.5),
  version: integer('version').notNull().default(1),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('agent_memories_grave_key').on(table.grave_id, table.memory_key),
]);

// ── dreams ──────────────────────────────────────────────────

export const dreams = pgTable('dreams', {
  id: text('id').primaryKey(),
  grave_id: text('grave_id').notNull().references(() => graves.id),
  prompt: text('prompt').notNull(),
  video_task_id: text('video_task_id'),
  video_url: text('video_url'),
  status: text('status').notNull().default('generating'), // 'generating' | 'completed' | 'failed'
  memory_sources: text('memory_sources'), // JSON array of source memory IDs
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
