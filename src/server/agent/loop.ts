/** Persistent Role conversation orchestration powered by the Pi Agent SDK. */
import {
  runAgentLoopContinue,
  type AgentContext,
  type AgentMessage,
  type AgentTool as PiAgentTool,
  type StreamFn,
} from '@earendil-works/pi-agent-core'
import {
  contentText,
  createModels,
  type Api,
  type AssistantMessage,
  type Message as PiMessage,
  type Model,
  type TSchema,
  type Usage,
} from '@earendil-works/pi-ai'
import { anthropicProvider } from '@earendil-works/pi-ai/providers/anthropic'
import { googleProvider } from '@earendil-works/pi-ai/providers/google'
import { minimaxCnProvider } from '@earendil-works/pi-ai/providers/minimax-cn'
import { minimaxProvider } from '@earendil-works/pi-ai/providers/minimax'
import { openaiProvider } from '@earendil-works/pi-ai/providers/openai'
import { openrouterProvider } from '@earendil-works/pi-ai/providers/openrouter'
import type { Grave } from '../../shared/contracts'
import { ContextManager, type Message } from './context'
import { createMemoryTools } from './tools'
import type { GhostTool } from './tools/types'

export type { GhostTool } from './tools/types'

const MAX_TOKENS = 4096
const MAX_TOOL_TURNS = 5
const FALLBACK = '...the signal fades into static.'

export interface GhostRuntime {
  model: Model<Api>
  stream: StreamFn
  apiKey?: string
}

export interface PiRuntimeConfig {
  providerId: string
  modelId: string
  apiKey?: string
}

const ZERO_USAGE: Usage = {
  input: 0,
  output: 0,
  cacheRead: 0,
  cacheWrite: 0,
  totalTokens: 0,
  cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
}

export function resolvePiRuntimeConfig(
  env: Record<string, string | undefined> = process.env,
): PiRuntimeConfig {
  const compatibilityUrl = env.ANTHROPIC_BASE_URL?.toLowerCase() ?? ''
  const inferredProvider = compatibilityUrl.includes('api.minimaxi.com')
    ? 'minimax-cn'
    : compatibilityUrl.includes('api.minimax.io')
      ? 'minimax'
      : 'openai'
  const providerId = env.PI_PROVIDER ?? inferredProvider
  const defaultModels: Record<string, string> = {
    openai: 'gpt-4.1-mini',
    anthropic: 'claude-sonnet-4-5',
    google: 'gemini-2.5-flash',
    openrouter: 'openai/gpt-4.1-mini',
    minimax: 'MiniMax-M2.7',
    'minimax-cn': 'MiniMax-M2.7',
  }
  const apiKey = env.PI_API_KEY
    ?? (providerId === 'minimax-cn' ? env.MINIMAX_CN_API_KEY ?? env.ANTHROPIC_API_KEY : undefined)
    ?? (providerId === 'minimax' ? env.MINIMAX_API_KEY ?? env.ANTHROPIC_API_KEY : undefined)

  return {
    providerId,
    modelId: env.PI_MODEL ?? defaultModels[providerId] ?? 'gpt-4.1-mini',
    apiKey,
  }
}

function createPiRuntime(): GhostRuntime {
  const { providerId, modelId, apiKey } = resolvePiRuntimeConfig()
  const models = createModels()
  switch (providerId) {
    case 'openai': models.setProvider(openaiProvider()); break
    case 'anthropic': models.setProvider(anthropicProvider()); break
    case 'google': models.setProvider(googleProvider()); break
    case 'openrouter': models.setProvider(openrouterProvider()); break
    case 'minimax': models.setProvider(minimaxProvider()); break
    case 'minimax-cn': models.setProvider(minimaxCnProvider()); break
    default: throw new Error(`Unsupported Pi provider: ${providerId}`)
  }
  const model = models.getModel(providerId, modelId)
  if (!model) throw new Error(`Pi model not found: ${providerId}/${modelId}`)

  return {
    model,
    stream: models.streamSimple.bind(models),
    apiKey,
  }
}

function toPiMessage(message: Message, timestamp: number, model: Model<Api>): AgentMessage {
  if (message.role === 'user') {
    return { role: 'user', content: message.content, timestamp }
  }

  return {
    role: 'assistant',
    content: [{ type: 'text', text: message.content }],
    api: model.api,
    provider: model.provider,
    model: model.id,
    usage: ZERO_USAGE,
    stopReason: 'stop',
    timestamp,
  }
}

function toPiTool(tool: GhostTool): PiAgentTool {
  return {
    name: tool.name,
    label: tool.name.replaceAll('_', ' '),
    description: tool.description,
    parameters: tool.input_schema as TSchema,
    async execute(_toolCallId, params) {
      const text = await tool.handler(params as Record<string, unknown>)
      return { content: [{ type: 'text', text }], details: { tool: tool.name } }
    },
  }
}

function isAssistant(message: AgentMessage): message is AssistantMessage {
  return message.role === 'assistant'
}

function isPiMessage(message: AgentMessage): message is PiMessage {
  return message.role === 'user' || message.role === 'assistant' || message.role === 'toolResult'
}

export class RoleAgent {
  constructor(
    private readonly tools: GhostTool[],
    private readonly context = new ContextManager(),
    private readonly runtime: GhostRuntime = createPiRuntime(),
  ) {}

  async chat(
    grave: Grave,
    sessionId: string,
    userMessage: string,
    signal?: AbortSignal,
  ): Promise<string> {
    return this.run(grave, sessionId, userMessage, signal)
  }

  async streamChat(
    grave: Grave,
    sessionId: string,
    userMessage: string,
    onDelta: (delta: string) => void,
    signal?: AbortSignal,
  ): Promise<string> {
    return this.run(grave, sessionId, userMessage, signal, onDelta)
  }

  private async run(
    grave: Grave,
    sessionId: string,
    userMessage: string,
    signal?: AbortSignal,
    onDelta?: (delta: string) => void,
  ): Promise<string> {
    const source = await this.context.buildMessages(grave, sessionId, userMessage)
    const systemPrompt = source.shift()?.content ?? ''
    const startedAt = Date.now() - source.length
    const transcript = source.map((message, index) => (
      toPiMessage(message, startedAt + index, this.runtime.model)
    ))
    const agentContext: AgentContext = {
      systemPrompt,
      messages: transcript,
      tools: [...this.tools, ...createMemoryTools(grave.id)].map(toPiTool),
    }

    let toolTurns = 0
    const generated = await runAgentLoopContinue(
      agentContext,
      {
        model: this.runtime.model,
        apiKey: this.runtime.apiKey,
        maxTokens: MAX_TOKENS,
        convertToLlm: (messages) => messages.filter(isPiMessage),
        toolExecution: 'sequential',
        shouldStopAfterTurn: ({ toolResults }) => {
          if (toolResults.length > 0) toolTurns += 1
          return toolTurns >= MAX_TOOL_TURNS
        },
      },
      (event) => {
        if (event.type !== 'message_update') return
        const update = event.assistantMessageEvent
        if (update.type === 'text_delta' && update.delta) onDelta?.(update.delta)
      },
      signal,
      this.runtime.stream,
    )

    const assistants = generated.filter(isAssistant)
    const failed = assistants.findLast((message) => message.stopReason === 'error')
    if (failed) throw new Error(failed.errorMessage ?? 'Pi agent request failed')

    const finalText = assistants
      .map((message) => contentText(message.content))
      .filter(Boolean)
      .at(-1) ?? FALLBACK

    await this.context.saveExchange(grave.id, sessionId, userMessage, finalText)
    return finalText
  }
}

export function createRoleAgent(): RoleAgent {
  return new RoleAgent([])
}

/** @deprecated Compatibility alias for the pre-Role class name. */
export { RoleAgent as GhostAgent }
