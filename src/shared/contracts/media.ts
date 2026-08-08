import { z } from 'zod'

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

export type GenerateImageRequest = z.infer<typeof GenerateImageRequestSchema>
export type GenerateSpeechRequest = z.infer<typeof GenerateSpeechRequestSchema>
export type GenerateVideoRequest = z.infer<typeof GenerateVideoRequestSchema>
