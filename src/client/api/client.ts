import type { ChatRequest, CreateGraveRequest, Dream, Grave } from '../../shared/contracts'

export interface PhotoUploadResult {
  url: string
  description: string
  memory_id: string
}

export const API_BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, init)
  const payload = await response.json().catch(() => null) as T | { detail?: string } | null
  if (!response.ok) {
    const detail = payload && typeof payload === 'object' && 'detail' in payload ? payload.detail : undefined
    throw new ApiError(response.status, detail ?? `Request failed (${response.status})`)
  }
  return payload as T
}

function jsonInit(method: string, body: unknown): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
}

export const graveApi = {
  list: () => request<Grave[]>('/api/graves'),
  create: (body: CreateGraveRequest) => request<Grave>('/api/graves', jsonInit('POST', body)),
  uploadPhoto: (graveId: string, photo: File) => {
    const form = new FormData()
    form.append('photo', photo)
    return request<PhotoUploadResult>(`/api/graves/${graveId}/photos`, { method: 'POST', body: form })
  },
}

export const summonApi = {
  createSession: (graveId: string) =>
    request<{ session_id: string; grave_id: string }>(`/api/summon/${graveId}/session`, { method: 'POST' }),

  async streamChat(
    graveId: string,
    body: ChatRequest,
    onDelta: (text: string) => void,
    signal?: AbortSignal,
  ) {
    const response = await fetch(
      `${API_BASE}/api/summon/${graveId}/chat/stream`,
      { ...jsonInit('POST', body), signal },
    )
    if (!response.ok || !response.body) throw new ApiError(response.status, 'Signal could not be opened')

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let eventType = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const eventLines = buffer.split('\n')
      buffer = eventLines.pop() ?? ''
      for (const line of eventLines) {
        if (line.startsWith('event: ')) eventType = line.slice(7).trim()
        if (line.startsWith('data: ') && eventType === 'message') {
          const data = line.slice(6)
          try { onDelta(JSON.parse(data) as string) } catch { onDelta(data) }
        }
        if (line.startsWith('data: ') && eventType === 'error') {
          const data = line.slice(6)
          let message = data
          try { message = JSON.parse(data) as string } catch { /* Keep text SSE data. */ }
          throw new ApiError(502, message)
        }
      }
    }
  },

  createDream: (graveId: string) => request<{ dream_id: string; prompt: string }>(
    `/api/summon/${graveId}/dream`, { method: 'POST' },
  ),
  listDreams: (graveId: string) => request<Dream[]>(`/api/summon/${graveId}/dreams`),
}

export const mediaApi = {
  listVoices: () => request<string[]>('/api/voices'),
  generateSpeech: (text: string, voice?: string) => request<{ audio_url?: string }>(
    '/api/generate/speech',
    jsonInit('POST', { text, ...(voice ? { voice } : {}) }),
  ),
}
