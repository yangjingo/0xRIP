import { join } from 'node:path'
import { tmpdir } from 'node:os'

export const PROJECT_ROOT = join(import.meta.dir, '..', '..', '..')
const defaultDataDir = process.env.NODE_ENV === 'test'
  ? join(tmpdir(), `0xrip-tests-${process.pid}`)
  : join(PROJECT_ROOT, '.rip')

export const RIP_DIR = process.env.RIP_DATA_DIR ?? defaultDataDir
export const PG_DATA_DIR = process.env.RIP_PG_DATA_DIR ?? join(RIP_DIR, 'pgdata')
export const ROLES_DIR = process.env.RIP_ROLES_DIR ?? join(PROJECT_ROOT, 'src', 'role')
