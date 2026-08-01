import { z } from 'zod'

export interface Grave {
  id: string
  name: string
  epitaph: string
  date: string
  skillType?: string
  position: [number, number, number]
  videoUrl?: string
  videoStatus?: 'none' | 'processing' | 'completed' | 'failed'
  voiceId?: string
  requiemUrl?: string
  memorialImageUrl?: string
  photos?: Array<{ url: string; description: string }>
}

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

export const CreateGraveRequestSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  epitaph: z.string().trim().min(1, 'Epitaph is required').max(500),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  skill_type: z.string().optional(),
  voice_id: z.string().optional(),
  generate_requiem: z.boolean().optional(),
  generate_memorial_image: z.boolean().optional(),
})

export const UpdateGraveRequestSchema = CreateGraveRequestSchema.pick({
  name: true,
  epitaph: true,
  date: true,
}).partial()

export const PromoteRequestSchema = z.object({ session_id: z.string().optional() })

export const GenerateImageRequestSchema = z.object({
  prompt: z.string().trim().min(1, 'Prompt is required'),
  aspect_ratio: z.enum(['1:1', '16:9', '9:16', '4:3', '3:4']).optional(),
})

export const GenerateSpeechRequestSchema = z.object({
  text: z.string().trim().min(1, 'Text is required').max(5000),
  voice: z.string().optional(),
})

export const GenerateVideoRequestSchema = z.object({
  prompt: z.string().trim().min(1, 'Prompt is required').max(2000),
})

export type ChatRequest = z.infer<typeof ChatRequestSchema>
export type CreateGraveRequest = z.infer<typeof CreateGraveRequestSchema>
export type PromoteRequest = z.infer<typeof PromoteRequestSchema>
export type GenerateImageRequest = z.infer<typeof GenerateImageRequestSchema>
export type GenerateSpeechRequest = z.infer<typeof GenerateSpeechRequestSchema>
export type GenerateVideoRequest = z.infer<typeof GenerateVideoRequestSchema>

export interface GraveRecord {
  id: string
  name: string
  epitaph: string
  date: string
  skill_type: string | null
  position_x: number
  position_y: number
  position_z: number
  video_task_id: string | null
  video_url: string | null
  voice_id?: string | null
  requiem_url?: string | null
  memorial_image_url?: string | null
  photos_json?: string | null
}

export function rowToGrave(row: GraveRecord): Grave {
  let photos: Grave['photos']
  if (row.photos_json) {
    try {
      photos = JSON.parse(row.photos_json) as Grave['photos']
    } catch {
      photos = undefined
    }
  }

  return {
    id: row.id,
    name: row.name,
    epitaph: row.epitaph,
    date: row.date,
    skillType: row.skill_type ?? undefined,
    position: [row.position_x, row.position_y, row.position_z],
    videoUrl: row.video_url ?? undefined,
    videoStatus: row.video_task_id ? (row.video_url ? 'completed' : 'processing') : 'none',
    voiceId: row.voice_id ?? undefined,
    requiemUrl: row.requiem_url ?? undefined,
    memorialImageUrl: row.memorial_image_url ?? undefined,
    photos,
  }
}
