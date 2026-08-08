import { chromium, expect, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { createServer as createHttpServer, type Server as HttpServer } from 'node:http'
import { join } from 'node:path'
import { createServer, type ViteDevServer } from 'vite'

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
}

declare global {
  interface Window {
    __RIP_WEBGL__?: WebGLDebugState
  }
}

function startFixtureApi(): Promise<HttpServer> {
  const grave = {
    id: '0xDEADBEEF', name: 'Satoshi', epitaph: 'The genesis block remains eternal.',
    date: '2009-01-03', skillType: 'immortal', position: [0, 5, 0], videoStatus: 'none',
  }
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
      response.end(JSON.stringify([grave]))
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
    server.listen(8000, '127.0.0.1', () => resolve(server))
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
  await page.waitForFunction(() => window.__RIP_WEBGL__?.signal === 'STABLE')
  const application = page.getByRole('application', { name: '0xRIP WebGL terminal graveyard' })
  await expect(application).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(1)
  await application.click({ position: { x: 4, y: 4 } })
  return application
}

async function clearInput(page: Page) {
  const state = await readState(page)
  for (let index = 0; index < state.input.length; index += 1) {
    await page.keyboard.press('Backspace')
  }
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
  expect(state.ritualStage).toBe('arrive')
  expect(state.lines).toContain('0xRIP — type / for commands.')
  await capture(page, 'arrival', viewport.name)
  mark('arrival')

  await typeCommand(page, '/dr')
  state = await waitForState(page, (current) => current.suggestionsVisible)
  expect(state.suggestionsVisible).toBe(true)
  await page.keyboard.press('ArrowDown')
  await waitForState(page, (current) => current.selectedSuggestion === 1)
  await page.keyboard.press('Tab')
  state = await waitForState(page, (current) => current.input === '/dreams ')
  expect(state.input).toBe('/dreams ')
  await clearInput(page)

  await runCommand(page, '/help')
  state = await waitForState(page, (current) => current.lines.some((line) => line.includes('/summon <id>')))
  expect(state.lines.some((line) => line.includes('/summon <id>'))).toBe(true)
  await runCommand(page, '/clear')
  state = await waitForState(page, (current) => current.lines.length === 0)
  expect(state.lines).toEqual([])
  mark('commands')

  await runCommand(page, '/summon 0xDEADBEEF')
  state = await waitForState(page, (current) => (
    current.mode === 'chat'
    && current.selectedGraveId === '0xDEADBEEF'
    && current.ritualStage === 'summon'
  ))
  expect(state.lines.some((line) => line.includes('Channel open: Satoshi [0xDEADBEEF]'))).toBe(true)
  await capture(page, 'selection', viewport.name)
  mark('selection')

  await checkBurial(context, viewport, viewport.name, errors)
  mark('burial')
  await capture(page, 'summon', viewport.name)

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
    api = await startFixtureApi()
    vite = await createServer({
      root: ROOT,
      logLevel: 'warn',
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
