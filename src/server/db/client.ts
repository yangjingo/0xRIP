import { PGlite } from '@electric-sql/pglite'
import { and, eq, isNull } from 'drizzle-orm'
import { drizzle as drizzlePglite, type PgliteDatabase } from 'drizzle-orm/pglite'
import { drizzle as drizzlePostgres } from 'drizzle-orm/postgres-js'
import { mkdirSync } from 'node:fs'
import postgres from 'postgres'
import { PG_DATA_DIR, RIP_DIR } from '../runtime/paths'
import { migrate } from './migrations'
import * as schema from './schema'

type Database = PgliteDatabase<typeof schema>

const databaseUrl = process.env.DATABASE_URL?.trim()

async function connect(): Promise<{ db: Database; close: () => Promise<void> }> {
  if (databaseUrl) {
    const client = postgres(databaseUrl, { max: 5 })
    await migrate((statement) => client.unsafe(statement))
    return {
      db: drizzlePostgres(client, { schema }) as unknown as Database,
      close: () => client.end({ timeout: 5 }),
    }
  }

  mkdirSync(RIP_DIR, { recursive: true })
  const client = await PGlite.create(PG_DATA_DIR)
  await migrate((statement) => client.exec(statement))
  return {
    db: drizzlePglite(client, { schema }),
    close: () => client.close(),
  }
}

const connection = await connect()

export const db = connection.db
export const closeDatabase = connection.close

export { and, eq, isNull }
