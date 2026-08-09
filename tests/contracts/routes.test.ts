import { beforeAll, describe, expect, test } from 'bun:test'
import { createApp } from '../../src/server/app'

const app = createApp({
  agent: { async chat() { return 'A voice through static.' } },
})

const fixtureDream = {
  id: '0xDREAM', prompt: 'A deterministic dream', videoUrl: null,
  status: 'generating', createdAt: '2026-08-01T00:00:00.000Z',
}

const adapterApp = createApp({
  agent: { async chat() { return 'A voice through static.' } },
  graves: {
    async listVoices() { return ['voice-fixture'] },
    async listRoles() {
      return [{
        slug: 'fixture', name: 'Fixture', description: 'A test persona', version: '1.0.0',
        userInvocable: true, category: 'Fixture', relationType: 'ai' as const,
      }]
    },
    async addGravePhoto(graveId, photo) {
      return { url: `.rip/${graveId}/${photo.name}`, description: 'A monochrome portrait', memory_id: '0xPHOTO' }
    },
    async setGraveVoice(graveId, voiceId) { return { grave_id: graveId, voice_id: voiceId } },
  },
  summon: {
    async generateRequiem() { return { audio_url: '.rip/requiem.mp3' } },
    async generateSessionSummary() { return 'A concise remembered exchange.' },
  },
  media: {
    async generateImage() { return '{"saved":["portrait.png"]}' },
    async generateSpeech() { return { audio_url: '.rip/speech.mp3' } },
    async generateVideo() { return '{"task_id":"video-task"}' },
    async getVideoTask() { return '{"status":"completed","url":"dream.mp4"}' },
  },
  dreams: {
    async createDream() {
      return { dream_id: fixtureDream.id, task_id: 'video-task', status: 'generating', prompt: fixtureDream.prompt }
    },
    async listDreams() { return [fixtureDream] },
    async getDream(_graveId, dreamId) { return dreamId === fixtureDream.id ? fixtureDream : null },
  },
})

function call(path: string, init?: RequestInit) {
  return app(new Request(`http://0xrip.test${path}`, init))
}

beforeAll(async () => {
  await call('/api/graves')
})

describe('HTTP compatibility contract', () => {
  test('exposes a deployment health check with CORS', async () => {
    const response = await call('/health')
    expect(response.status).toBe(200)
    expect(response.headers.get('access-control-allow-origin')).toBe('*')
    expect(await response.json()).toEqual({ status: 'ok' })
  })

  test('serves the default grave with the stable wire shape', async () => {
    const response = await call('/api/graves')
    const graves = await response.json()
    expect(response.status).toBe(200)
    expect(graves).toHaveLength(12)
    expect(graves[0]).toMatchObject({
      id: '0xDEADBEEF', name: 'Satoshi', skillType: 'immortal',
      position: [0, 5, 0], videoStatus: 'none',
    })
    expect(new Set(graves.map((grave: { skillType?: string }) => grave.skillType)).size).toBe(12)
    expect((await (await call('/api/graves')).json())).toHaveLength(12)
  })

  test('keeps CORS and JSON error envelopes stable', async () => {
    const preflight = await call('/api/graves', { method: 'OPTIONS' })
    expect(preflight.status).toBe(204)
    expect(preflight.headers.get('access-control-allow-origin')).toBe('*')

    const missing = await call('/api/not-real')
    expect(missing.status).toBe(404)
    expect(await missing.json()).toEqual({ detail: 'Not found' })
  })

  test('returns 422 for an invalid grave payload', async () => {
    const response = await call('/api/graves', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '', epitaph: 'x', date: 'not-a-date' }),
    })
    expect(response.status).toBe(422)
    expect(await response.json()).toHaveProperty('detail')
  })

  test('preserves grave, profile, session, memory, and delete workflows', async () => {
    const createdResponse = await call('/api/graves', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Ada', epitaph: 'Still computing', date: '2024-01-01' }),
    })
    const created = await createdResponse.json()
    expect(createdResponse.status).toBe(200)
    expect(created).toMatchObject({ name: 'Ada', videoStatus: 'none' })

    const updated = await call(`/api/graves/${created.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ epitaph: 'The engine remains' }),
    })
    expect(await updated.json()).toMatchObject({ id: created.id, epitaph: 'The engine remains' })

    const profile = await call(`/api/graves/${created.id}/profile`)
    expect(await profile.json()).toMatchObject({ grave_id: created.id })
    const profileUpdate = await call(`/api/graves/${created.id}/profile`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: '# Ada\n\nA programmable memory.' }),
    })
    expect(await profileUpdate.json()).toEqual({ grave_id: created.id, updated: true })
    const memories = await call(`/api/graves/${created.id}/memories`)
    expect(await memories.json()).toEqual([])

    const session = await call(`/api/summon/${created.id}/session`, { method: 'POST' })
    const sessionBody = await session.json()
    expect(sessionBody).toMatchObject({ grave_id: created.id })
    const sessions = await call(`/api/summon/${created.id}/sessions`)
    expect((await sessions.json()).length).toBe(1)
    const promotion = await call(`/api/summon/${created.id}/promote`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
    })
    expect(await promotion.json()).toEqual({ promoted: 0, memory_ids: [] })

    const chat = await call(`/api/summon/${created.id}/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Hello', session_id: sessionBody.session_id }),
    })
    expect(await chat.json()).toEqual({
      reply: 'A voice through static.', role: 'ghost', session_id: sessionBody.session_id,
    })
    expect(await (await call(`/api/summon/${created.id}/dreams`)).json()).toEqual([])

    const deleted = await call(`/api/graves/${created.id}`, { method: 'DELETE' })
    expect(await deleted.json()).toMatchObject({ deleted: true, grave_id: created.id })
    expect((await call(`/api/graves/${created.id}`)).status).toBe(404)
  })

  test('covers discovery, grave assets, summon services, media, and dream route shapes', async () => {
    for (const path of ['/api/roles', '/api/skills']) {
      const roles = await adapterApp(new Request(`http://0xrip.test${path}`))
      expect(roles.status).toBe(200)
      expect(await roles.json()).toEqual([expect.objectContaining({ slug: 'fixture', relationType: 'ai' })])
    }
    expect(await (await adapterApp(new Request('http://0xrip.test/api/voices'))).json()).toEqual(['voice-fixture'])

    const createdResponse = await adapterApp(new Request('http://0xrip.test/api/graves', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Route Fixture', epitaph: 'Every boundary speaks', date: '2026-08-01' }),
    }))
    const created = await createdResponse.json()

    const photo = new FormData()
    photo.append('photo', new File(['pixels'], 'portrait.png', { type: 'image/png' }))
    expect(await (await adapterApp(new Request(`http://0xrip.test/api/graves/${created.id}/photos`, {
      method: 'POST', body: photo,
    }))).json()).toEqual({
      url: `.rip/${created.id}/portrait.png`, description: 'A monochrome portrait', memory_id: '0xPHOTO',
    })
    expect(await (await adapterApp(new Request(`http://0xrip.test/api/graves/${created.id}/voice`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ voice_id: 'voice-fixture' }),
    }))).json()).toEqual({ grave_id: created.id, voice_id: 'voice-fixture' })

    expect(await (await adapterApp(new Request(`http://0xrip.test/api/summon/${created.id}/requiem`, {
      method: 'POST',
    }))).json()).toEqual({ audio_url: '.rip/requiem.mp3' })
    expect(await (await adapterApp(new Request(`http://0xrip.test/api/summon/${created.id}/sessions/session-a/summary`, {
      method: 'POST',
    }))).json()).toEqual({ session_id: 'session-a', summary: 'A concise remembered exchange.' })

    const mediaCases = [
      ['/api/generate/image', { prompt: 'portrait' }, '{"saved":["portrait.png"]}'],
      ['/api/generate/speech', { text: 'remember me' }, { audio_url: '.rip/speech.mp3' }],
      ['/api/generate/video', { prompt: 'a fading signal' }, '{"task_id":"video-task"}'],
    ] as const
    for (const [path, body, expected] of mediaCases) {
      const response = await adapterApp(new Request(`http://0xrip.test${path}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      }))
      expect(response.status).toBe(200)
      expect(await response.json()).toEqual(expected)
    }
    expect(await (await adapterApp(new Request('http://0xrip.test/api/generate/video/video-task'))).json())
      .toBe('{"status":"completed","url":"dream.mp4"}')

    const dream = await adapterApp(new Request(`http://0xrip.test/api/summon/${created.id}/dream`, { method: 'POST' }))
    expect(await dream.json()).toEqual({
      dream_id: fixtureDream.id, task_id: 'video-task', status: 'generating', prompt: fixtureDream.prompt,
    })
    expect(await (await adapterApp(new Request(`http://0xrip.test/api/summon/${created.id}/dreams`))).json())
      .toEqual([fixtureDream])
    expect(await (await adapterApp(new Request(
      `http://0xrip.test/api/summon/${created.id}/dreams/${fixtureDream.id}`,
    ))).json()).toEqual(fixtureDream)

    await adapterApp(new Request(`http://0xrip.test/api/graves/${created.id}`, { method: 'DELETE' }))
  })

  test.each([
    ['/api/generate/image', {}],
    ['/api/generate/speech', {}],
    ['/api/generate/video', {}],
  ])('validates %s before calling a media provider', async (path, body) => {
    const response = await call(path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
    expect(response.status).toBe(422)
    expect(await response.json()).toHaveProperty('detail')
  })

  test('returns an explicit unavailable response when no media provider is configured', async () => {
    const response = await call('/api/generate/image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'a remembered place' }),
    })
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({
      detail: 'Image generation is not configured. 0xRIP currently runs a Pi text agent and local memory only.',
    })
  })

  test.each([
    ['/api/graves/0xDEADBEEF', 'PUT', { date: 'yesterday' }, undefined],
    ['/api/graves/0xDEADBEEF/voice', 'POST', {}, undefined],
    ['/api/graves/0xDEADBEEF/profile', 'PUT', {}, undefined],
    ['/api/summon/0xDEADBEEF/chat', 'POST', {}, undefined],
    ['/api/summon/0xDEADBEEF/chat/stream', 'POST', {}, undefined],
    ['/api/graves/0xDEADBEEF/photos', 'POST', undefined, new FormData()],
  ])('returns 422 for invalid %s input', async (path, method, body, form) => {
    const response = await call(path, form
      ? { method, body: form }
      : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    expect(response.status).toBe(422)
    expect(await response.json()).toHaveProperty('detail')
  })

  test.each([
    ['/api/graves/0xABSENT', 'GET'],
    ['/api/graves/0xABSENT', 'PUT'],
    ['/api/graves/0xABSENT', 'DELETE'],
    ['/api/graves/0xABSENT/memories', 'GET'],
    ['/api/graves/0xABSENT/photos', 'POST'],
    ['/api/graves/0xABSENT/voice', 'POST'],
    ['/api/graves/0xABSENT/profile', 'GET'],
    ['/api/summon/0xABSENT/session', 'POST'],
    ['/api/summon/0xABSENT/sessions', 'GET'],
    ['/api/summon/0xABSENT/requiem', 'POST'],
    ['/api/summon/0xABSENT/dream', 'POST'],
    ['/api/summon/0xDEADBEEF/dreams/0xABSENT', 'GET'],
  ])('returns 404 for missing resource at %s', async (path, method) => {
    const needsJson = method === 'PUT' || path.endsWith('/voice')
    const response = await call(path, {
      method,
      ...(needsJson ? {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(method === 'PUT' ? {} : { voice_id: 'voice' }),
      } : {}),
    })
    expect(response.status).toBe(404)
    expect(await response.json()).toHaveProperty('detail')
  })

  test('streams the injected agent reply using the existing SSE event names', async () => {
    const sessionResponse = await call('/api/summon/0xDEADBEEF/session', { method: 'POST' })
    const { session_id } = await sessionResponse.json()
    const response = await call('/api/summon/0xDEADBEEF/chat/stream', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Are you there?', session_id }),
    })
    const body = await response.text()
    expect(response.headers.get('content-type')).toContain('text/event-stream')
    expect(body).toContain('event: status')
    expect(body).toContain('event: message')
    expect(body).toContain('event: done')
    const statusData = body.match(/event: status\ndata: (.+)/)?.[1]
    const doneData = body.match(/event: done\ndata: (.+)/)?.[1]
    expect(JSON.parse(JSON.parse(statusData!))).toEqual({ status: 'thinking', session_id })
    expect(JSON.parse(JSON.parse(doneData!))).toEqual({ session_id })
    const chunks = [...body.matchAll(/event: message\ndata: (.+)/g)]
      .map((match) => JSON.parse(match[1]) as string).join('')
    expect(chunks).toBe('A voice through static.')
  })

  test('forwards native agent deltas without post-response character simulation', async () => {
    const streamingApp = createApp({
      agent: {
        async chat() { throw new Error('non-streaming path must not run') },
        async streamChat(_grave, _sessionId, _message, onDelta) {
          onDelta('native ')
          await Promise.resolve()
          onDelta('delta')
          return 'native delta'
        },
      },
    })
    const response = await streamingApp(new Request(
      'http://0xrip.test/api/summon/0xDEADBEEF/chat/stream', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Stream now' }),
      },
    ))
    const body = await response.text()
    const chunks = [...body.matchAll(/event: message\ndata: (.+)/g)]
      .map((match) => JSON.parse(match[1]) as string)
    expect(chunks).toEqual(['native ', 'delta'])
    expect(body).toContain('event: done')
  })

  test('uses a redacted SSE error event when the agent fails', async () => {
    const failingApp = createApp({
      agent: { async chat() { throw new Error('secret prompt and credential') } },
    })
    const response = await failingApp(new Request(
      'http://0xrip.test/api/summon/0xDEADBEEF/chat/stream', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Are you there?' }),
      },
    ))
    const body = await response.text()
    expect(body).toContain('event: error')
    expect(body).toContain('signal lost')
    expect(body).not.toContain('secret prompt')
    expect(body).not.toContain('event: done')
  })

  test('cancels the injected agent when the SSE consumer disconnects', async () => {
    let cancelled = false
    const cancellableApp = createApp({
      agent: {
        chat(_grave, _sessionId, _message, signal) {
          return new Promise((_resolve, reject) => {
            signal?.addEventListener('abort', () => {
              cancelled = true
              reject(signal.reason)
            }, { once: true })
          })
        },
      },
    })
    const sessionResponse = await cancellableApp(new Request(
      'http://0xrip.test/api/summon/0xDEADBEEF/session', { method: 'POST' },
    ))
    const { session_id } = await sessionResponse.json()
    const response = await cancellableApp(new Request(
      'http://0xrip.test/api/summon/0xDEADBEEF/chat/stream', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Wait forever', session_id }),
      },
    ))
    const reader = response.body!.getReader()
    const first = new TextDecoder().decode((await reader.read()).value)
    expect(first).toContain('event: status')
    await reader.cancel('visitor left')
    await Bun.sleep(0)
    expect(cancelled).toBe(true)
  })
})
