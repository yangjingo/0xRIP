# Free Demo Deployment

This runbook owns the no-card demonstration deployment on branch `demo/free-postgres`. It does not replace the production-oriented `main` branch.

## Decision record

On 2026-08-09 the paid Render deployment was paused before resource creation because SQLite requires a paid web instance with a persistent disk. A separate branch was chosen so the product can be demonstrated without changing the production persistence decision:

| Branch | Compute | Durable database | Intended use |
| --- | --- | --- | --- |
| `main` | Render Starter | SQLite on a persistent disk | Later production deployment |
| `demo/free-postgres` | Render Free Web Service | Render Free Postgres | Time-limited public demo |

The demo branch changes only the database and deployment adapters. HTTP routes, SSE events, the 12 Role NPCs, Pi Agent behavior, Three.js/WebGL interaction, and memory semantics remain contract-compatible.

## Free architecture

```text
Vercel Preview: React + Three.js/WebGL
  -> VITE_API_URL
       -> Render Free Web Service: Bun API + Pi Agent
            -> DATABASE_URL
                 -> Render Free Postgres
```

Local development and tests use file-backed PGlite, a PostgreSQL-compatible WASM runtime supported by Bun. Render injects its managed connection string through `DATABASE_URL`; the server selects the remote `postgres.js` adapter automatically.

## Live deployment record

The free demonstration environment was deployed on 2026-08-09 from commit `621f131` on `demo/free-postgres`:

| Surface | URL | Verified state |
| --- | --- | --- |
| Three.js/WebGL frontend | <https://0xrip-previvew.vercel.app> | User-selected stable alias; Vercel Preview `Ready` |
| Bun/Pi Agent API | <https://zeroxrip-demo-api.onrender.com> | Render Free Web Service `live` |
| Health check | <https://zeroxrip-demo-api.onrender.com/health> | `200`, `{ "status": "ok" }` |
| Role contract | <https://zeroxrip-demo-api.onrender.com/api/roles> | `200`, 12 Role NPCs |

Render normalized the requested service name `0xrip-demo-api` to the public hostname prefix `zeroxrip-demo-api`. The managed database is `0xrip-demo-db`; its connection string remains private and is injected through the Blueprint. Vercel stores `VITE_API_URL` only for Preview deployments of `demo/free-postgres`. Deployment `0xrip-az2n7qoaq-yangjing-s-projects.vercel.app` is assigned to `0xrip-previvew.vercel.app` and the generated demo-branch alias; `0xrip.vercel.app` remains on the Production deployment.

## Free-tier limits

This is a demonstration environment, not durable production infrastructure:

- Render supplies 750 Free instance hours per workspace per calendar month.
- A Free web service spins down after 15 minutes without inbound HTTP or WebSocket traffic. The first request after sleep has a cold start.
- Render Free Postgres has 1 GB of storage and expires 30 days after creation. It has no backups; after expiry there is a 14-day upgrade grace period before deletion.
- The Free web service filesystem is ephemeral. PostgreSQL rows survive service sleep and redeploy, but profile markdown, uploaded photos, generated assets, short-term exchange files, and summaries under `RIP_DATA_DIR` do not.
- Durable demo data therefore includes graves, session rows, promoted memories, evolving `agent_memories`, and dream compatibility rows. A real production launch must use the paid `main` design or move the remaining file-owned state to durable object storage/database tables.
- MiniMax inference is not supplied by Render. Pi requests still consume the configured model provider's own quota.

Official limits: [Render free instances](https://render.com/docs/free), [Render Blueprint specification](https://render.com/docs/blueprint-spec).

## Repository changes

The demo branch owns these deployment differences:

- `src/server/db/schema.ts` uses Drizzle PostgreSQL tables and timezone-aware timestamps;
- `src/server/db/client.ts` selects file-backed PGlite locally or `postgres.js` when `DATABASE_URL` exists;
- `src/server/db/migrations.ts` applies idempotent PostgreSQL DDL at startup;
- `render.yaml` provisions `0xrip-demo-api` and `0xrip-demo-db` on Free plans in Singapore;
- `tests/smoke/persistence.ts` verifies the PostgreSQL-compatible local store across an API process restart;
- architecture tests prevent the demo Blueprint from regressing to a paid disk.

No SQLite data is automatically copied from `main`. This isolation is intentional: a demo deployment must never mutate or imply migration of later production data.

## Compatibility invariant

The backend change is an adapter substitution, not an API revision. The following surfaces must stay identical to `main`:

- every existing `/health`, `/api/graves`, `/api/roles`, `/api/skills`, `/api/summon`, media, and dream route;
- request validation, status codes, JSON field names, and error-envelope shape;
- SSE event names and ordering: `status`, incremental `message`, `done`, and redacted `error`;
- the 12 stable Role IDs, Skill discovery, Agent selection, Pi prompt construction, and `evolve_memory` semantics;
- the frontend transport modules and Three.js/WebGL UI.

This branch does not modify `src/client/` or `src/shared/`. The unchanged contract suite exercises the same HTTP workflows against the PostgreSQL adapter, while the architecture suite verifies that the Blueprint uses Free compute/database resources and no persistent disk.

## Local verification

No local PostgreSQL installation is required:

```powershell
git switch demo/free-postgres
bun install --frozen-lockfile
bun run check
bun run test:persistence
bun run test:visual
```

For an integration test against any PostgreSQL server, set a disposable database URL before starting the API:

```powershell
$env:DATABASE_URL = 'postgresql://user:password@host/database'
bun run start
```

Never commit the connection string. Without `DATABASE_URL`, the API stores its local PGlite data under `RIP_PG_DATA_DIR` or `.rip/pgdata`.

## Render deployment

The Blueprint must be read from the pushed demo branch:

```powershell
git push -u origin demo/free-postgres
```

Open:

```text
https://dashboard.render.com/blueprint/new?repo=https://github.com/yangjingo/0xRIP
```

Then:

1. Set **Branch** to `demo/free-postgres` before applying the Blueprint.
2. Confirm both resources show the Free plan: `0xrip-demo-api` and `0xrip-demo-db`.
3. Enter the MiniMax-compatible secret only in `PI_API_KEY`.
4. Apply the Blueprint. No payment card should be required for these two Free resources.
5. Wait for the API deploy to become live and copy its exact `*.onrender.com` origin.

The root Blueprint intentionally omits preview-environment configuration. Do not add the obsolete `previews.generation: none` value.

## Vercel Preview

Keep the free demo isolated from the eventual Production environment. Add the Render demo origin only to Vercel Preview:

The repository owns the frontend deployment contract in `vercel.json`. It pins
Vercel to Bun 1.x and the frozen lockfile, publishes only `dist`, restores
`index.html` for deep SPA routes, and gives fingerprinted `/assets/*` files a
one-year immutable cache. `.vercelignore` keeps backend code, local databases,
test artifacts, and documentation out of the frontend upload. The ignored build
step only rebuilds when frontend/shared sources or their build inputs change;
backend-only commits continue through Render without spending a Vercel build.

```powershell
$apiOrigin = 'https://<exact-render-demo-origin>'
vercel env add VITE_API_URL preview demo/free-postgres --value $apiOrigin --yes
vercel deploy . -y
```

If the variable already exists:

```powershell
vercel env update VITE_API_URL preview demo/free-postgres --value $apiOrigin --yes
vercel deploy . -y
```

Do not use `--prod` for this branch. The Vercel Production target remains reserved for the paid `main` deployment.

## Acceptance checks

```powershell
$apiOrigin = 'https://<exact-render-demo-origin>'
Invoke-RestMethod "$apiOrigin/health"
$roles = Invoke-RestMethod "$apiOrigin/api/roles"
if ($roles.Count -ne 12) { throw "Expected 12 Role NPCs" }
```

Then verify the Vercel Preview:

1. The WebGL world renders and reports 12 NPCs.
2. The terminal starts closed at the bottom and opens after selecting an Agent.
3. Agent text arrives as incremental SSE chunks.
4. An `evolve_memory` update remains after the web service sleeps or redeploys.
5. The first request after 15 idle minutes is allowed to cold-start.

For the recorded deployment, `bun run check` reported 76 passing tests, 0 failures, 277 assertions, and a successful production build. `bun run test:persistence` passed the process-restart smoke test, while `bun run test:visual` passed seven WebGL ritual states at two viewports. Rerun the gate before every deployment rather than treating this record as permanent evidence.

## Tools used

| Tool | Purpose |
| --- | --- |
| Git | Isolate the free adapter on `demo/free-postgres` and preserve `main`. |
| Bun | Install dependencies, run the server, typecheck, test, and build. |
| Drizzle ORM | Preserve typed service queries while changing SQL dialect. |
| PGlite | Run persistent PostgreSQL-compatible local and restart tests without Docker. |
| `postgres.js` | Connect the Bun API to Render's managed PostgreSQL URL. |
| Render Blueprint and Dashboard | Provision the Free API and Free Postgres resources. |
| Vercel CLI | Publish an isolated frontend Preview with the demo API origin. |
| Chrome with the ChatGPT Chrome Extension | Reuse the authenticated Render session for Blueprint review and deployment. |

## End of trial

Before the 30-day database expiry, either export any demo data worth keeping or let Render delete it. Do not merge this branch into `main` merely to retain the demo. A production PostgreSQL migration requires an explicit data migration plan for SQLite plus the remaining filesystem-owned state.
