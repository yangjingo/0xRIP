import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))
const dataDir = await mkdtemp(join(tmpdir(), '0xrip-persistence-'))

const reservation = Bun.serve({
  port: 0,
  fetch: () => new Response('reserved'),
})
const port = reservation.port
await reservation.stop(true)

function startApi() {
  return Bun.spawn([process.execPath, 'src/server/index.ts'], {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
      RIP_DATA_DIR: dataDir,
      RIP_DB_PATH: join(dataDir, '0xrip.db'),
      MMX_CONFIG_DIR: join(dataDir, 'mmx'),
    },
    stdout: 'ignore',
    stderr: 'ignore',
  })
}

async function waitForHealth() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`)
      if (response.ok) return
    } catch {
      // The child is still starting.
    }
    await Bun.sleep(100)
  }
  throw new Error('API did not become healthy')
}

async function stopApi(process: ReturnType<typeof startApi>) {
  process.kill()
  await process.exited
}

let api = startApi()

try {
  await waitForHealth()
  const createdResponse = await fetch(`http://127.0.0.1:${port}/api/graves`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Persistence Probe',
      epitaph: 'The disk remembers',
      date: '2026-08-02',
    }),
  })
  if (!createdResponse.ok) throw new Error(`Create failed: ${createdResponse.status}`)
  const created = await createdResponse.json() as { id: string }

  await stopApi(api)
  api = startApi()
  await waitForHealth()

  const persistedResponse = await fetch(
    `http://127.0.0.1:${port}/api/graves/${created.id}`,
  )
  if (!persistedResponse.ok) {
    throw new Error(`Persisted read failed: ${persistedResponse.status}`)
  }
  const persisted = await persistedResponse.json() as { id: string }
  if (persisted.id !== created.id) throw new Error('Persisted record ID changed')

  console.log('persistence smoke passed: SQLite survived an API process restart')
} finally {
  if (api.exitCode === null) await stopApi(api)
  await rm(dataDir, { recursive: true, force: true })
}
