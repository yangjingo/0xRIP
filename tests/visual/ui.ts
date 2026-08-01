import { chromium, expect, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { createServer as createHttpServer, type Server as HttpServer } from 'node:http'
import { join } from 'node:path'
import { createServer, type ViteDevServer } from 'vite'

const ROOT = join(import.meta.dirname, '..', '..')
const BASELINE = join(import.meta.dirname, 'baseline')
const GHOST_REPLY = 'I remember the first block, and the silence that followed.'
const viewports = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '390x844', width: 390, height: 844 },
] as const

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

async function preparePage(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(`
    window.Audio = class FixtureAudio {
      constructor(src) { this.src = src; this.volume = 1; this.loop = false; }
      play() { return Promise.resolve(); }
      pause() {}
    };
  `)
  await page.goto('http://127.0.0.1:5173', { waitUntil: 'domcontentloaded' })
  await page.addStyleTag({
    content: '*,*::before,*::after{animation:none!important;transition:none!important}',
  })
  const terminal = page.getByRole('region', { name: '0xRIP terminal' })
  await expect(terminal).toBeVisible()
  return terminal
}

async function runCommand(page: Page, label: string, value: string) {
  const input = page.getByLabel(label)
  await input.fill(value)
  await input.press('Escape')
  await input.press('Enter')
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
  const terminal = await preparePage(page)
  await runCommand(page, 'Terminal command', '/bury')
  await expect(page.getByLabel('Burial ritual response')).toBeVisible()
  await expect(terminal).toHaveAttribute('data-mode', 'bury')
  await expect(terminal).toContainText('BURIAL RITUAL')
  await expect(page.locator('.ritual-arc .is-current')).toContainText('BURY')
  await capture(page, 'burial', name)
  await page.close()
}

async function checkViewport(
  browser: Browser,
  viewport: typeof viewports[number],
) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  const errors: string[] = []
  captureErrors(page, errors)
  const terminal = await preparePage(page)

  await expect(page.getByRole('heading', { name: '0xRIP' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Ritual arc' })).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(1)
  await expect(terminal).toContainText('0xRIP — type / for commands.')
  await expect(page.locator('.ritual-arc .is-current')).toContainText('ARRIVE')
  await capture(page, 'arrival', viewport.name)

  const command = page.getByLabel('Terminal command')
  await command.fill('/dr')
  await expect(page.getByRole('listbox', { name: 'Command suggestions' })).toBeVisible()
  await command.press('ArrowDown')
  await command.press('Tab')
  await expect(command).toHaveValue('/dreams ')
  await command.fill('')
  await runCommand(page, 'Terminal command', '/help')
  await expect(terminal).toContainText('/summon <id>')
  await runCommand(page, 'Terminal command', '/clear')
  await expect(terminal.getByRole('log')).toBeEmpty()

  await page.waitForFunction(
    () => document.querySelector('.signal-readout')?.textContent?.includes('STABLE'),
  )
  if (viewport.width >= 800) {
    for (const [xOffset, yOffset] of [[0, 0], [-10, 0], [10, 0], [0, -12], [0, 12]]) {
      await page.mouse.click(viewport.width / 2 + xOffset, viewport.height * 0.43 + yOffset)
      await page.waitForTimeout(250)
      if ((await terminal.innerText()).includes('Selected: 0xDEADBEEF')) break
    }
    await expect(terminal).toContainText('Selected: 0xDEADBEEF')
  } else {
    await runCommand(page, 'Terminal command', '/summon 0xDEADBEEF')
    await expect(page.getByLabel('Message the summoned soul')).toBeVisible()
    await expect(page.locator('.signal-readout')).toContainText('0xDEADBEEF')
  }
  await capture(page, 'selection', viewport.name)
  if (viewport.width < 800) {
    await runCommand(page, 'Message the summoned soul', '/quit')
    await expect(page.getByLabel('Terminal command')).toBeVisible()
    await runCommand(page, 'Terminal command', '/clear')
  }

  await checkBurial(context, viewport, viewport.name, errors)

  await runCommand(page, 'Terminal command', '/summon 0xDEADBEEF')
  await expect(page.getByLabel('Message the summoned soul')).toBeVisible()
  await expect(terminal).toHaveAttribute('data-mode', 'chat')
  await expect(terminal).toContainText('Channel open: Satoshi [0xDEADBEEF]')
  await expect(page.locator('.ritual-arc .is-current')).toContainText('SUMMON')
  await capture(page, 'summon', viewport.name)

  await runCommand(page, 'Message the summoned soul', 'Do you remember?')
  await expect(terminal).toContainText(GHOST_REPLY)
  await expect(page.getByLabel('Ghost speaking')).toBeVisible()
  await capture(page, 'speaking', viewport.name)

  await runCommand(page, 'Message the summoned soul', '/quit')
  await expect(page.getByLabel('Terminal command')).toBeVisible()
  await expect(terminal).toHaveAttribute('data-mode', 'cmd')
  await expect(terminal).toContainText('Channel closed.')
  await expect(page.locator('.ritual-arc .is-current')).toContainText('LEAVE')
  await capture(page, 'quit', viewport.name)

  await runCommand(page, 'Terminal command', '/dream 0xDEADBEEF')
  await expect(terminal).toContainText('Dream generating: 0xDREAM')
  await runCommand(page, 'Terminal command', '/dreams 0xDEADBEEF')
  await expect(terminal).toContainText('Dreams for 0xDEADBEEF:')
  await expect(page.locator('.ritual-arc .is-current')).toContainText('DREAM')
  await capture(page, 'dream', viewport.name)

  expect(errors).toEqual([])
  await Promise.race([context.close(), new Promise((resolve) => setTimeout(resolve, 5_000))])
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
      server: { host: '127.0.0.1', port: 5173, strictPort: true },
    })
    await vite.listen()
    browser = await chromium.launch({ headless: true })
    for (const viewport of viewports) await checkViewport(browser, viewport)
    console.log('visual checks passed: 7 ritual states × 2 TypeScript Playwright viewports')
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
