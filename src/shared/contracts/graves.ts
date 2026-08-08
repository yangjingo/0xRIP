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

export type CreateGraveRequest = z.infer<typeof CreateGraveRequestSchema>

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
