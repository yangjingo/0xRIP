import type { ChatResponse } from '../../../shared/contracts'
import { ChatRequestSchema, PromoteRequestSchema, rowToGrave } from '../../../shared/contracts'
import { generateSessionSummary } from '../../services/memory'
import { generateRequiem } from '../../services/media'
import { getGrave } from '../../services/grave'
import { promoteMemories } from '../../services/promotion'
import { createSession, listSessions } from '../../services/session'
import { error, eventStream, json } from '../responses'

export interface ChatAgent {
  chat: (
    grave: ReturnType<typeof rowToGrave>,
    sessionId: string,
    message: string,
    signal?: AbortSignal,
  ) => Promise<string>
  streamChat?: (
    grave: ReturnType<typeof rowToGrave>,
    sessionId: string,
    message: string,
    onDelta: (delta: string) => void,
    signal?: AbortSignal,
  ) => Promise<string>
}

export const defaultSummonRouteServices = {
  generateSessionSummary, generateRequiem, getGrave, promoteMemories, createSession, listSessions,
}
export type SummonRouteServices = typeof defaultSummonRouteServices

async function ensureSession(services: SummonRouteServices, graveId: string, requested?: string) {
  return requested ?? (await services.createSession(graveId)).session_id
}

function interruptedReply() {
  return '...... (灵魂干扰: signal lost) ......'
}

export async function handleSummonRoutes(
  req: Request,
  path: string,
  agent: ChatAgent,
  services: SummonRouteServices = defaultSummonRouteServices,
): Promise<Response | null> {
  const method = req.method
  const sessionRoute = path.match(/^\/api\/summon\/([^/]+)\/session$/)
  if (sessionRoute && method === 'POST') {
    if (!await services.getGrave(sessionRoute[1])) return error('Soul not found.', 404)
    return json(await services.createSession(sessionRoute[1]))
  }
  const sessionsRoute = path.match(/^\/api\/summon\/([^/]+)\/sessions$/)
  if (sessionsRoute && method === 'GET') {
    if (!await services.getGrave(sessionsRoute[1])) return error('Soul not found.', 404)
    return json(await services.listSessions(sessionsRoute[1]))
  }

  const chatRoute = path.match(/^\/api\/summon\/([^/]+)\/chat$/)
  if (chatRoute && method === 'POST') {
    const parsed = ChatRequestSchema.safeParse(await req.json())
    if (!parsed.success) return error(parsed.error.message, 422)
    const grave = await services.getGrave(chatRoute[1])
    if (!grave) return error('Soul not found.', 404)
    const sessionId = await ensureSession(services, grave.id, parsed.data.session_id)
    try {
      return json({
        reply: await agent.chat(rowToGrave(grave), sessionId, parsed.data.message, req.signal),
        role: 'ghost', session_id: sessionId,
      } satisfies ChatResponse)
    } catch {
      return json({
        reply: interruptedReply(), role: 'system', session_id: sessionId,
      } satisfies ChatResponse)
    }
  }

  const streamRoute = path.match(/^\/api\/summon\/([^/]+)\/chat\/stream$/)
  if (streamRoute && method === 'POST') {
    const parsed = ChatRequestSchema.safeParse(await req.json())
    if (!parsed.success) return error(parsed.error.message, 422)
    const grave = await services.getGrave(streamRoute[1])
    if (!grave) return error('Soul not found.', 404)
    const sessionId = await ensureSession(services, grave.id, parsed.data.session_id)
    const graveView = rowToGrave(grave)

    const streamAbort = new AbortController()
    let cancelled = false
    const forwardAbort = () => streamAbort.abort(req.signal.reason)
    if (req.signal.aborted) forwardAbort()
    else req.signal.addEventListener('abort', forwardAbort, { once: true })

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder()
        const emit = (event: string, data: string) => {
          if (!cancelled && !streamAbort.signal.aborted) controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
          )
        }
        try {
          emit('status', JSON.stringify({ status: 'thinking', session_id: sessionId }))
          if (agent.streamChat) {
            await agent.streamChat(
              graveView,
              sessionId,
              parsed.data.message,
              (delta) => emit('message', delta),
              streamAbort.signal,
            )
          } else {
            const reply = await agent.chat(graveView, sessionId, parsed.data.message, streamAbort.signal)
            emit('message', reply)
          }
          if (!streamAbort.signal.aborted) emit('done', JSON.stringify({ session_id: sessionId }))
        } catch {
          if (!streamAbort.signal.aborted) emit('error', interruptedReply())
        } finally {
          req.signal.removeEventListener('abort', forwardAbort)
          if (!cancelled) controller.close()
        }
      },
      cancel(reason) {
        cancelled = true
        streamAbort.abort(reason)
        req.signal.removeEventListener('abort', forwardAbort)
      },
    })
    return eventStream(stream)
  }

  const requiemRoute = path.match(/^\/api\/summon\/([^/]+)\/requiem$/)
  if (requiemRoute && method === 'POST') {
    const grave = await services.getGrave(requiemRoute[1])
    return grave ? json(await services.generateRequiem(grave)) : error('Soul not found.', 404)
  }
  const promoteRoute = path.match(/^\/api\/summon\/([^/]+)\/promote$/)
  if (promoteRoute && method === 'POST') {
    const parsed = PromoteRequestSchema.safeParse(await req.json())
    if (!parsed.success) return error(parsed.error.message, 422)
    if (!await services.getGrave(promoteRoute[1])) return error('Soul not found.', 404)
    return json(await services.promoteMemories(promoteRoute[1], parsed.data.session_id))
  }
  const summaryRoute = path.match(/^\/api\/summon\/([^/]+)\/sessions\/([^/]+)\/summary$/)
  if (summaryRoute && method === 'POST') {
    if (!await services.getGrave(summaryRoute[1])) return error('ERROR: Soul not found.\n可能原因：[量子退相干] | [管理员删除] | [从未存在过]', 404)
    return json({ session_id: summaryRoute[2], summary: await services.generateSessionSummary(summaryRoute[1], summaryRoute[2]) })
  }
  return null
}
