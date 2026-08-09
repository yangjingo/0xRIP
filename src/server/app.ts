/** HTTP composition root. Product work lives in route groups and services. */

import { createRoleAgent } from './agent/loop';
import { error, json, preflight } from './http/responses';
import { defaultGraveRouteServices, handleGraveRoutes, type GraveRouteServices } from './http/routes/graves';
import { defaultMediaRouteServices, handleMediaRoutes, type MediaRouteServices } from './http/routes/media';
import { defaultDreamRouteServices, handleDreamRoutes, type DreamRouteServices } from './http/routes/dreams';
import { defaultSummonRouteServices, handleSummonRoutes, type ChatAgent, type SummonRouteServices } from './http/routes/summon';
import { FeatureUnavailableError } from './services/media';

// ── Router ──────────────────────────────────────────────────

export interface AppDependencies {
  agent?: ChatAgent;
  graves?: Partial<GraveRouteServices>;
  summon?: Partial<SummonRouteServices>;
  media?: Partial<MediaRouteServices>;
  dreams?: Partial<DreamRouteServices>;
}

/** Build the HTTP application. Dependencies are injectable for contract tests. */
export function createApp(dependencies: AppDependencies = {}) {
  const agent = dependencies.agent ?? createRoleAgent();
  const graveServices = { ...defaultGraveRouteServices, ...dependencies.graves };
  const summonServices = { ...defaultSummonRouteServices, ...dependencies.summon };
  const mediaServices = { ...defaultMediaRouteServices, ...dependencies.media };
  const dreamServices = { ...defaultDreamRouteServices, ...dependencies.dreams };

  return async function handleRequest(req: Request): Promise<Response> {
    const path = new URL(req.url).pathname;

    if (req.method === 'OPTIONS') return preflight();
    if (req.method === 'GET' && path === '/health') {
      return json({ status: 'ok' });
    }

    try {
      const graveResponse = await handleGraveRoutes(req, path, graveServices);
      if (graveResponse) return graveResponse;
      const summonResponse = await handleSummonRoutes(req, path, agent, summonServices);
      if (summonResponse) return summonResponse;

      const mediaResponse = await handleMediaRoutes(req, path, mediaServices);
      if (mediaResponse) return mediaResponse;
      const dreamResponse = await handleDreamRoutes(req, path, dreamServices);
      if (dreamResponse) return dreamResponse;

      return error('Not found', 404);
    } catch (err) {
      if (err instanceof FeatureUnavailableError) return error(err.message, err.status);
      console.error('Unhandled error:', err);
      return error('Internal server error', 500);
    }
  }
}
