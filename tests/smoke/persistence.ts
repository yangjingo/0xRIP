import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))
const dataDir = await mkdtemp(join(tmpdir(), '0xrip-persistence-'))

// The smoke test owns both ends of this loopback connection. Do not let a
// developer or CI proxy intercept health checks and API requests.
process.env.NO_PROXY = [process.env.NO_PROXY, '127.0.0.1', 'localhost']
  .filter(Boolean)
  .join(',')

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
    stdout: 'pipe',
    stderr: 'pipe',
  })
}

type ApiProcess = ReturnType<typeof startApi>

async function processFailure(process: ApiProcess) {
  const [stdout, stderr] = await Promise.all([
    new Response(process.stdout).text(),
    new Response(process.stderr).text(),
  ])
  return [stdout, stderr].filter(Boolean).join('\n').trim()
}

async function waitForHealth(process: ApiProcess) {
  let lastObservation = 'no response'
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (process.exitCode !== null) {
      throw new Error(`API exited before becoming healthy: ${await processFailure(process)}`)
    }
    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`)
      if (response.ok) return
      lastObservation = `HTTP ${response.status}`
    } catch (error) {
      lastObservation = error instanceof Error ? error.message : String(error)
    }
    await Bun.sleep(100)
  }
  throw new Error(`API did not become healthy before the 5 second deadline: ${lastObservation}`)
}

async function stopApi(process: ApiProcess) {
  process.kill()
  await process.exited
}

let api = startApi()

try {
  await waitForHealth(api)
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
  await waitForHealth(api)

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
