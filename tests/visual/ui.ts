import { chromium, expect, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { createServer as createHttpServer, type Server as HttpServer } from 'node:http'
import { join } from 'node:path'
import { createServer, type ViteDevServer } from 'vite'
import { DEFAULT_ROLES } from '../../src/role/catalog.ts'

const ROOT = join(import.meta.dirname, '..', '..')
const BASELINE = join(import.meta.dirname, 'baseline')
let webUrl = ''
const GHOST_REPLY = 'I remember the first block, and the silence that followed.'
const viewports = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '390x844', width: 390, height: 844 },
] as const

interface WebGLDebugState {
  mode: string
  input: string
  lines: string[]
  signal: string
  ritualStage: string
  selectedGraveId?: string
  speaking: boolean
  suggestionsVisible: boolean
  selectedSuggestion: number
  agentCount: number
  panelOpen: boolean
  cursor: number
  historyDepth: number
  keyStrike: number
  experience: 'isometric-memorial'
}

declare global {
  interface Window {
    __RIP_WEBGL__?: WebGLDebugState
  }
}

function startFixtureApi(): Promise<{ server: HttpServer; url: string }> {
  const graves = DEFAULT_ROLES.map((role) => ({
    id: role.id, name: role.name, epitaph: role.epitaph,
    date: '2026-08-09', skillType: role.slug, position: role.position, videoStatus: 'none',
  }))
  const grave = graves[0]
  const dream = {
    id: '0xDREAM', prompt: 'Static gathers into the shape of a remembered sunrise.',
    videoUrl: null, status: 'generating', createdAt: '2026-08-01T00:00:00.000Z',
  }
  const server = createHttpServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname
    response.setHeader('Access-Control-Allow-Origin', '*')
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    if (request.method === 'OPTIONS') {
      response.writeHead(204).end()
    } else if (path === '/api/graves' && request.method === 'GET') {
      response.setHeader('Content-Type', 'application/json')
      response.end(JSON.stringify(graves))
    } else if (/^\/api\/summon\/[^/]+\/session$/.test(path) && request.method === 'POST') {
      response.setHeader('Content-Type', 'application/json')
      response.end(JSON.stringify({ session_id: 'visual-session', grave_id: grave.id }))
    } else if (/^\/api\/summon\/[^/]+\/chat\/stream$/.test(path) && request.method === 'POST') {
      response.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' })
      response.write('event: status\ndata: "thinking"\n\n')
      for (let index = 0; index < GHOST_REPLY.length; index += 3) {
        response.write(`event: message\ndata: ${JSON.stringify(GHOST_REPLY.slice(index, index + 3))}\n\n`)
      }
      response.end('event: done\ndata: "visual-session"\n\n')
    } else if (path === '/api/generate/speech' && request.method === 'POST') {
      response.setHeader('Content-Type', 'application/json')
      response.end(JSON.stringify({ audio_url: 'fixture://ghost-voice' }))
    } else if (/^\/api\/summon\/[^/]+\/dream$/.test(path) && request.method === 'POST') {
      response.setHeader('Content-Type', 'application/json')
      response.end(JSON.stringify({
        dream_id: dream.id, task_id: 'fixture-task', status: dream.status, prompt: dream.prompt,
      }))
    } else if (/^\/api\/summon\/[^/]+\/dreams$/.test(path) && request.method === 'GET') {
      response.setHeader('Content-Type', 'application/json')
      response.end(JSON.stringify([dream]))
    } else {
      response.writeHead(404, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify({ detail: 'Not found' }))
    }
  })
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      if (!address || typeof address === 'string') {
        reject(new Error('Visual fixture API did not expose a TCP port'))
        return
      }
      resolve({ server, url: `http://127.0.0.1:${address.port}` })
    })
  })
}

function closeHttpServer(server: HttpServer) {
  return new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
    server.closeAllConnections()
  })
}

async function readState(page: Page) {
  return page.evaluate(() => window.__RIP_WEBGL__) as Promise<WebGLDebugState>
}

async function waitForState(page: Page, predicate: (state: WebGLDebugState) => boolean) {
  await expect.poll(async () => predicate(await readState(page)), { timeout: 10_000 }).toBe(true)
  return readState(page)
}

async function preparePage(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(`
    window.Audio = class FixtureAudio {
      constructor(src) { this.src = src; this.volume = 1; this.loop = false; }
      play() { return Promise.resolve(); }
      pause() {}
    };
    window.AudioContext = class FixtureAudioContext {};
  `)
  await page.goto(webUrl, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => (
    window.__RIP_WEBGL__?.signal === 'STABLE'
    && window.__RIP_WEBGL__.agentCount > 0
  ))
  const application = page.getByRole('application', { name: '0xRIP WebGL terminal graveyard' })
  await expect(application).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(1)
  await application.click({ position: { x: 4, y: 4 } })
  return application
}

async function clearInput(page: Page) {
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Control+K')
  await waitForState(page, (current) => current.input === '')
}

async function typeCommand(page: Page, value: string) {
  await clearInput(page)
  await page.keyboard.type(value)
  await waitForState(page, (state) => state.input === value)
}

async function runCommand(page: Page, value: string) {
  await typeCommand(page, value)
  await page.keyboard.press('Escape')
  await waitForState(page, (state) => !state.suggestionsVisible)
  await page.keyboard.press('Enter')
  await waitForState(page, (state) => state.input === '')
}

function captureErrors(page: Page, errors: string[]) {
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
}

function capture(page: Page, state: string, viewport: string) {
  return page.screenshot({ path: join(BASELINE, `${state}-${viewport}.png`), fullPage: true })
}

async function checkBurial(
  context: BrowserContext,
  viewport: { width: number; height: number },
  name: string,
  errors: string[],
) {
  const page = await context.newPage()
  await page.setViewportSize(viewport)
  captureErrors(page, errors)
  await preparePage(page)
  await runCommand(page, '/bury')
  const state = await waitForState(page, (current) => (
    current.mode === 'bury'
    && current.ritualStage === 'bury'
    && current.lines.some((line) => line.includes('BURIAL RITUAL'))
  ))
  expect(state.lines).toContain('BURIAL RITUAL')
  await capture(page, 'burial', name)
  await page.close()
}

async function checkViewport(browser: Browser, viewport: typeof viewports[number]) {
  const mark = (state: string) => console.log(`[visual] ${viewport.name}: ${state}`)
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  const errors: string[] = []
  captureErrors(page, errors)
  await preparePage(page)

  let state = await readState(page)
  expect(state.signal).toBe('STABLE')
  expect(state.agentCount).toBe(DEFAULT_ROLES.length)
  expect(state.experience).toBe('isometric-memorial')
  expect(state.ritualStage).toBe('arrive')
  expect(state.panelOpen).toBe(false)
  expect(state.lines).toContain('Click an Agent to open a channel. Type / for system commands.')
  await capture(page, 'arrival', viewport.name)
  mark('arrival')

  await typeCommand(page, '/hep')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.type('l')
  state = await waitForState(page, (current) => current.input === '/help' && current.cursor === 4)
  expect(state.keyStrike).toBeGreaterThan(0)
  await page.keyboard.press('Control+A')
  await waitForState(page, (current) => current.cursor === 0)
  await page.keyboard.press('Control+E')
  await waitForState(page, (current) => current.cursor === 5)
  await page.keyboard.press('Control+U')
  await waitForState(page, (current) => current.input === '')
  await page.keyboard.press('Control+Y')
  await waitForState(page, (current) => current.input === '/help')
  await page.keyboard.press('Escape')
  await waitForState(page, (current) => !current.suggestionsVisible)
  await page.keyboard.press('Enter')
  state = await waitForState(page, (current) => current.historyDepth === 1 && current.input === '')
  await page.keyboard.press('ArrowUp')
  await waitForState(page, (current) => current.input === '/help')
  await page.keyboard.press('Control+C')
  await waitForState(page, (current) => current.input === '')

  await typeCommand(page, '/dr')
  state = await waitForState(page, (current) => current.suggestionsVisible)
  expect(state.panelOpen).toBe(true)
  expect(state.suggestionsVisible).toBe(true)
  await page.keyboard.press('ArrowDown')
  await waitForState(page, (current) => current.selectedSuggestion === 1)
  await page.keyboard.press('Tab')
  state = await waitForState(page, (current) => current.input === '/dreams ')
  expect(state.input).toBe('/dreams ')
  await clearInput(page)

  await runCommand(page, '/help')
  state = await waitForState(page, (current) => current.lines.some((line) => line.includes('/bury')))
  expect(state.lines.some((line) => line.includes('/bury'))).toBe(true)
  await capture(page, 'commands', viewport.name)
  await runCommand(page, '/clear')
  state = await waitForState(page, (current) => current.lines.length === 0)
  expect(state.lines).toEqual([])
  expect(state.panelOpen).toBe(false)
  mark('commands')

  await page.mouse.click(
    viewport.width >= 1000 ? 540 : 110,
    viewport.width >= 1000 ? 485 : 490,
  )
  state = await waitForState(page, (current) => (
    current.mode === 'chat'
    && current.panelOpen
    && current.selectedGraveId === '0xDEADBEEF'
    && current.ritualStage === 'summon'
  ))
  expect(state.lines.some((line) => line.includes('Agent linked: Satoshi [0xDEADBEEF]'))).toBe(true)
  await capture(page, 'selection', viewport.name)
  mark('selection')

  await checkBurial(context, viewport, viewport.name, errors)
  mark('burial')

  await runCommand(page, 'Do you remember?')
  state = await waitForState(page, (current) => (
    current.lines.includes(GHOST_REPLY) && current.speaking
  ))
  expect(state.speaking).toBe(true)
  await capture(page, 'speaking', viewport.name)
  mark('speaking')

  await runCommand(page, '/quit')
  state = await waitForState(page, (current) => (
    current.mode === 'cmd'
    && !current.panelOpen
    && current.ritualStage === 'leave'
    && current.lines.includes('Channel closed.')
  ))
  expect(state.selectedGraveId).toBe('0xDEADBEEF')
  await capture(page, 'quit', viewport.name)
  mark('quit')

  await runCommand(page, '/dream 0xDEADBEEF')
  await waitForState(page, (current) => current.lines.some((line) => line.includes('Dream generating: 0xDREAM')))
  await runCommand(page, '/dreams 0xDEADBEEF')
  state = await waitForState(page, (current) => (
    current.ritualStage === 'dream'
    && current.lines.some((line) => line.includes('Dreams for 0xDEADBEEF:'))
  ))
  expect(state.ritualStage).toBe('dream')
  await capture(page, 'dream', viewport.name)
  mark('dream')

  expect(errors).toEqual([])
  await Promise.race([context.close(), new Promise((resolve) => setTimeout(resolve, 5_000))])
  mark('complete')
}

async function main() {
  let browser: Browser | undefined
  let vite: ViteDevServer | undefined
  let api: HttpServer | undefined
  try {
    const fixture = await startFixtureApi()
    api = fixture.server
    vite = await createServer({
      root: ROOT,
      logLevel: 'warn',
      define: { 'import.meta.env.VITE_API_URL': JSON.stringify(fixture.url) },
      server: { host: '127.0.0.1', port: 0 },
    })
    await vite.listen()
    const address = vite.httpServer?.address()
    if (!address || typeof address === 'string') throw new Error('Visual Vite server did not expose a TCP port')
    webUrl = `http://127.0.0.1:${address.port}`
    browser = await chromium.launch({ headless: true })
    for (const viewport of viewports) await checkViewport(browser, viewport)
    console.log('visual checks passed: 7 WebGL ritual states × 2 TypeScript Playwright viewports')
  } finally {
    if (browser) await Promise.race([browser.close(), new Promise((resolve) => setTimeout(resolve, 5_000))])
    if (vite) await Promise.race([vite.close(), new Promise((resolve) => setTimeout(resolve, 5_000))])
    if (api) await closeHttpServer(api)
  }
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error)
    process.exit(1)
  },
)
