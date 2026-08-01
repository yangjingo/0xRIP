/** Process boundary: initialize storage, compose the app, and listen. */
import { createApp } from './app'
import { ensureDefaultGrave } from './services/grave'

const port = Number.parseInt(process.env.PORT ?? '8000', 10)

await ensureDefaultGrave()

Bun.serve({
  port,
  fetch: createApp(),
  idleTimeout: 120,
})

console.log(`0xRIP backend running on http://localhost:${port}`)
