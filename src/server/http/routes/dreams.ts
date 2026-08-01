import { createDream, getDream, listDreams } from '../../services/dream'
import { getGrave } from '../../services/grave'
import { error, json } from '../responses'

export const defaultDreamRouteServices = { createDream, getDream, listDreams, getGrave }
export type DreamRouteServices = typeof defaultDreamRouteServices

export async function handleDreamRoutes(
  req: Request,
  path: string,
  services: DreamRouteServices = defaultDreamRouteServices,
): Promise<Response | null> {
  const createRoute = path.match(/^\/api\/summon\/([^/]+)\/dream$/)
  if (createRoute && req.method === 'POST') {
    const grave = await services.getGrave(createRoute[1])
    if (!grave) return error('Soul not found.', 404)
    try { return json(await services.createDream(grave)) }
    catch { return error('Dream generation failed.', 500) }
  }
  const listRoute = path.match(/^\/api\/summon\/([^/]+)\/dreams$/)
  if (listRoute && req.method === 'GET') return json(await services.listDreams(listRoute[1]))

  const detailRoute = path.match(/^\/api\/summon\/([^/]+)\/dreams\/([^/]+)$/)
  if (detailRoute && req.method === 'GET') {
    const dream = await services.getDream(detailRoute[1], detailRoute[2])
    return dream ? json(dream) : error('Dream not found.', 404)
  }
  return null
}
