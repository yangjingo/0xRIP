import { CreateGraveRequestSchema, UpdateGraveRequestSchema, rowToGrave } from '../../../shared/contracts'
import { createGrave, deleteGrave, ensureDefaultRoleNpcs, getGrave, listGraves, updateGrave } from '../../services/grave'
import { addGravePhoto, listGraveMemories, setGraveVoice } from '../../services/grave-assets'
import { readProfile, writeProfile } from '../../services/memory'
import { listRoles } from '../../services/roles'
import { listVoices, startBurialMedia } from '../../services/media'
import { error, json } from '../responses'

const MISSING_SOUL = 'ERROR: Soul not found.\n可能原因：[量子退相干] | [管理员删除] | [从未存在过]'

export const defaultGraveRouteServices = {
  createGrave, deleteGrave, ensureDefaultRoleNpcs, getGrave, listGraves, updateGrave,
  addGravePhoto, listGraveMemories, setGraveVoice,
  readProfile, writeProfile, listRoles, listVoices, startBurialMedia,
}

export type GraveRouteServices = typeof defaultGraveRouteServices

export async function handleGraveRoutes(
  req: Request,
  path: string,
  services: GraveRouteServices = defaultGraveRouteServices,
): Promise<Response | null> {
  const method = req.method

  if (path === '/api/graves' && method === 'GET') {
    await services.ensureDefaultRoleNpcs()
    return json((await services.listGraves()).map(rowToGrave))
  }
  if (path === '/api/graves' && method === 'POST') {
    const parsed = CreateGraveRequestSchema.safeParse(await req.json())
    if (!parsed.success) return error(parsed.error.message, 422)
    const row = await services.createGrave(parsed.data)
    await services.writeProfile(row.id, `# ${row.name}\n\n${row.epitaph}`)
    services.startBurialMedia(row, {
      requiem: parsed.data.generate_requiem,
      memorialImage: parsed.data.generate_memorial_image,
    })
    return json(rowToGrave(row))
  }
  if ((path === '/api/roles' || path === '/api/skills') && method === 'GET') {
    return json(await services.listRoles())
  }
  if (path === '/api/voices' && method === 'GET') return json(await services.listVoices())

  const detail = path.match(/^\/api\/graves\/([^/]+)$/)
  if (detail && method === 'GET') {
    const grave = await services.getGrave(detail[1])
    return grave ? json(rowToGrave(grave)) : error(MISSING_SOUL, 404)
  }
  if (detail && method === 'PUT') {
    const parsed = UpdateGraveRequestSchema.safeParse(await req.json())
    if (!parsed.success) return error(parsed.error.message, 422)
    const grave = await services.updateGrave(detail[1], parsed.data)
    if (!grave) return error(MISSING_SOUL, 404)
    if (parsed.data.name || parsed.data.epitaph) await services.writeProfile(grave.id, `# ${grave.name}\n\n${grave.epitaph}`)
    return json(rowToGrave(grave))
  }
  if (detail && method === 'DELETE') {
    if (!await services.deleteGrave(detail[1])) return error(MISSING_SOUL, 404)
    return json({ deleted: true, grave_id: detail[1], message: '数据已风化。灵魂从「可招魂」迁入「仅存于记忆」。' })
  }

  const memoryRoute = path.match(/^\/api\/graves\/([^/]+)\/memories$/)
  if (memoryRoute && method === 'GET') {
    if (!await services.getGrave(memoryRoute[1])) return error(MISSING_SOUL, 404)
    return json(await services.listGraveMemories(memoryRoute[1]))
  }
  const photoRoute = path.match(/^\/api\/graves\/([^/]+)\/photos$/)
  if (photoRoute && method === 'POST') {
    if (!await services.getGrave(photoRoute[1])) return error('Soul not found.', 404)
    const form = await req.formData().catch(() => null)
    const photo = form?.get('photo')
    if (!(photo instanceof File)) return error('Photo file is required. Use multipart/form-data with field "photo".', 422)
    return json(await services.addGravePhoto(photoRoute[1], photo))
  }
  const voiceRoute = path.match(/^\/api\/graves\/([^/]+)\/voice$/)
  if (voiceRoute && method === 'POST') {
    if (!await services.getGrave(voiceRoute[1])) return error('Soul not found.', 404)
    const body = await req.json() as { voice_id?: string }
    if (!body.voice_id) return error('voice_id is required', 422)
    return json(await services.setGraveVoice(voiceRoute[1], body.voice_id))
  }
  const profileRoute = path.match(/^\/api\/graves\/([^/]+)\/profile$/)
  if (profileRoute && method === 'GET') {
    if (!await services.getGrave(profileRoute[1])) return error(MISSING_SOUL, 404)
    return json({ grave_id: profileRoute[1], profile: await services.readProfile(profileRoute[1]) })
  }
  if (profileRoute && method === 'PUT') {
    if (!await services.getGrave(profileRoute[1])) return error(MISSING_SOUL, 404)
    const body = await req.json() as { content?: string }
    if (!body.content) return error('Profile content is required', 422)
    await services.writeProfile(profileRoute[1], body.content)
    return json({ grave_id: profileRoute[1], updated: true })
  }
  return null
}
