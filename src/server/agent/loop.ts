/** Ghost conversation orchestration powered by the Pi agent runtime. */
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
import { minimaxCnProvider } from '@earendil-works/pi-ai/providers/minimax-cn'
import type { Grave } from '../../shared/contracts'
import { ContextManager, type Message } from './context'
import { allTools } from './tools'
import type { GhostTool } from './tools/types'

export type { GhostTool } from './tools/types'

const MODEL_ID = 'MiniMax-M2.7'
const MAX_TOKENS = 4096
const MAX_TOOL_TURNS = 5
const FALLBACK = '...the signal fades into static.'

export interface GhostRuntime {
  model: Model<Api>
  stream: StreamFn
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

function createMiniMaxRuntime(): GhostRuntime {
  const models = createModels()
  models.setProvider(minimaxCnProvider())
  const model = models.getModel('minimax-cn', MODEL_ID)
  if (!model) throw new Error(`Pi model not found: minimax-cn/${MODEL_ID}`)

  return {
    model,
    stream: models.streamSimple.bind(models),
    apiKey: process.env.MINIMAX_CN_API_KEY ?? process.env.ANTHROPIC_API_KEY,
  }
}

function toPiMessage(message: Message, timestamp: number): AgentMessage {
  if (message.role === 'user') {
    return { role: 'user', content: message.content, timestamp }
  }

  return {
    role: 'assistant',
    content: [{ type: 'text', text: message.content }],
    api: 'anthropic-messages',
    provider: 'minimax-cn',
    model: MODEL_ID,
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

export class GhostAgent {
  constructor(
    private readonly tools: GhostTool[],
    private readonly context = new ContextManager(),
    private readonly runtime: GhostRuntime = createMiniMaxRuntime(),
  ) {}

  async chat(
    grave: Grave,
    sessionId: string,
    userMessage: string,
    signal?: AbortSignal,
  ): Promise<string> {
    const source = await this.context.buildMessages(grave, sessionId, userMessage)
    const systemPrompt = source.shift()?.content ?? ''
    const startedAt = Date.now() - source.length
    const transcript = source.map((message, index) => toPiMessage(message, startedAt + index))
    const agentContext: AgentContext = {
      systemPrompt,
      messages: transcript,
      tools: this.tools.map(toPiTool),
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
      () => {},
      signal,
      this.runtime.stream,
    )

    const assistants = generated.filter(isAssistant)
    const failed = assistants.findLast((message) => message.stopReason === 'error')
    if (failed) throw new Error(failed.errorMessage ?? 'MiniMax agent request failed')

    const finalText = assistants
      .map((message) => contentText(message.content))
      .filter(Boolean)
      .at(-1) ?? FALLBACK

    await this.context.saveExchange(grave.id, sessionId, userMessage, finalText)
    return finalText
  }
}

export function createGhostAgent(): GhostAgent {
  return new GhostAgent(allTools)
}
