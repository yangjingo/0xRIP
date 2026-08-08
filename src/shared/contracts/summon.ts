import { z } from 'zod'

export interface SessionInfo {
  id: string
  grave_id: string
  started_at: string | null
  ended_at: string | null
  memory_count: number
}

export interface ChatResponse {
  reply: string
  role: string
  session_id: string
}

export interface Dream {
  id: string
  prompt: string
  videoUrl?: string | null
  status: 'generating' | 'completed' | 'failed'
  createdAt: string | null
}

export const ChatRequestSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty'),
  session_id: z.string().optional(),
})

export const PromoteRequestSchema = z.object({ session_id: z.string().optional() })

export type ChatRequest = z.infer<typeof ChatRequestSchema>
export type PromoteRequest = z.infer<typeof PromoteRequestSchema>
