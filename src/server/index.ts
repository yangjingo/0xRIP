/** Process boundary: initialize storage, compose the app, and listen. */
import { createApp } from './app'
import { ensureDefaultRoleNpcs } from './services/grave'

const port = Number.parseInt(process.env.PORT ?? '8000', 10)

await ensureDefaultRoleNpcs()

Bun.serve({
  hostname: '0.0.0.0',
  port,
  fetch: createApp(),
  idleTimeout: 120,
})

console.log(`0xRIP backend listening on 0.0.0.0:${port}`)
