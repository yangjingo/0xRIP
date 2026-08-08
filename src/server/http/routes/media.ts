import { GenerateImageRequestSchema, GenerateSpeechRequestSchema, GenerateVideoRequestSchema } from '../../../shared/contracts'
import { generateImage, generateSpeech, generateVideo, getVideoTask } from '../../services/media'
import { error, json } from '../responses'

export const defaultMediaRouteServices = { generateImage, generateSpeech, generateVideo, getVideoTask }
export type MediaRouteServices = typeof defaultMediaRouteServices

export async function handleMediaRoutes(
  req: Request,
  path: string,
  services: MediaRouteServices = defaultMediaRouteServices,
): Promise<Response | null> {
  if (path === '/api/generate/image' && req.method === 'POST') {
    const parsed = GenerateImageRequestSchema.safeParse(await req.json())
    if (!parsed.success) return error(parsed.error.message, 422)
    return json(await services.generateImage(parsed.data.prompt, parsed.data.aspect_ratio))
  }
  if (path === '/api/generate/speech' && req.method === 'POST') {
    const parsed = GenerateSpeechRequestSchema.safeParse(await req.json())
    if (!parsed.success) return error(parsed.error.message, 422)
    return json(await services.generateSpeech(parsed.data.text, parsed.data.voice))
  }
  if (path === '/api/generate/video' && req.method === 'POST') {
    const parsed = GenerateVideoRequestSchema.safeParse(await req.json())
    if (!parsed.success) return error(parsed.error.message, 422)
    return json(await services.generateVideo(parsed.data.prompt))
  }
  const statusRoute = path.match(/^\/api\/generate\/video\/([^/]+)$/)
  if (statusRoute && req.method === 'GET') return json(await services.getVideoTask(statusRoute[1]))
  return null
}
