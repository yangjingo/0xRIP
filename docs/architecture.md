# Current Architecture

Updated 2026-08-08. This document describes the code that is deployed from `main`. Historical migration decisions and preserved compatibility gates remain in [`refactor.md`](refactor.md); product intent belongs in [`story/story.md`](story/story.md).

## System Context

0xRIP is a two-process Bun/TypeScript application:

```text
Browser (React + React Three Fiber, one WebGL canvas)
        |
        | JSON, multipart, SSE
        v
Bun HTTP API
   |         |                 |
   |         |                 +--> MiniMax through mmx-cli
   |         +--------------------> MiniMax M2.7 through Pi SDK
   +--> SQLite + Markdown/media files under RIP_DATA_DIR
```

The browser is stateless across reloads except for data reloaded from the API. The API owns all durable state and all provider credentials. MiniMax inference is remote even when runtime data is stored locally.

## Runtime Composition

- `src/server/index.ts` is the process entry. It opens the storage modules through imports, ensures the default grave, composes the HTTP app, and starts `Bun.serve` on `0.0.0.0`.
- `src/server/app.ts` is the HTTP composition root. It creates the default ghost agent, merges injectable route dependencies used by tests, handles CORS/health/not-found responses, and dispatches to four route groups.
- `scripts/start.ts` is the production launcher. It authenticates `mmx-cli` from the configured API key before importing the server entry.
- `render.yaml` deploys the API with one persistent volume. `RIP_DATA_DIR`, `RIP_DB_PATH`, and `MMX_CONFIG_DIR` all point at `/var/data` in production.
- Vite builds the React client for static hosting. `VITE_API_URL` selects the API origin; local development defaults to `http://localhost:8000`. All visible UI is rendered inside one Three.js/WebGL canvas; React only composes the scene and input adapters.

Module imports currently instantiate the SQLite connection and run migrations eagerly. Dependency injection exists at the route boundary, not at the database or provider boundary.

## Source Boundaries

| Boundary | Current responsibility | May depend on |
| --- | --- | --- |
| `src/shared/contracts/` | Domain-split Zod request schemas, API-facing types, and row-to-wire mapping | Zod and platform-neutral code only |
| `src/shared/commands.ts` | Terminal command inventory and parsing | Platform-neutral code only |
| `src/client/api/` | API origin, JSON/multipart requests, SSE decoding, public client errors | Shared contracts |
| `src/client/features/` | Burial, summon, dream, terminal state, and the CanvasTexture terminal renderer | Client API, sound boundary, shared types, Three.js |
| `src/client/components/canvas/` | React Three Fiber world objects and scene composition | Feature rendering and client store |
| `src/client/store/` | Grave collection and cross-scene selection/speaking state | Shared types |
| `src/server/http/` | Path/method matching, transport validation, public response shapes, SSE framing | Services and shared contracts |
| `src/server/services/` | Grave, asset, session, promotion, dream, media, skill, and split filesystem/SQLite memory workflows | Database, filesystem, provider adapter |
| `src/server/agent/` | Prompt/context assembly and bounded Pi tool loop | Services plus Pi SDK |
| `src/server/db/` | Drizzle schema, SQLite connection, additive startup migrations | Bun SQLite and runtime paths |
| `src/server/runtime/` | Project, data, database, and skill paths | Environment and Node path APIs |

The executable architecture tests enforce that the process entry stays small, HTTP routes do not import storage/providers directly, browser `fetch` calls stay in `client/api`, shared code does not import client or server modules, and the visible client surface remains a single WebGL canvas without DOM overlays.

## WebGL Client Surface

`app.tsx` mounts one React Three Fiber `Canvas`. The world camera renders graves, ghost, lighting, grid, fog, and post-processing. `features/terminal/webgl-terminal.tsx` mounts a HUD plane in the same WebGL context; `terminal-texture.ts` paints terminal chrome, text, prompts, suggestions, signal state, and ritual markers into an offscreen canvas that becomes a Three.js `CanvasTexture`.

Keyboard, paste, wheel, and file-selection adapters remain browser APIs, but they produce no visible DOM controls. A read-only `window.__RIP_WEBGL__` state bridge exists for deterministic Playwright assertions; it is not a second interface or a persistence layer.

## HTTP Surface

`app.ts` dispatches in this order:

1. Grave routes: grave CRUD, profiles, photos, memories, skills, and voices.
2. Summon routes: sessions, JSON/SSE chat, requiem, summaries, and promotion.
3. Media routes: direct image, speech, and video generation plus video task polling.
4. Dream routes: memory-derived video submission, listing, and per-dream polling.

All public JSON errors use `{ "detail": string }`. SSE chat emits `status`, `message`, `done`, or redacted `error` events. Route contract tests inject faux services and an agent, so no live provider is required.

## Core Flows

### Burial

```text
/bury -> terminal model -> burial hook -> client/api
       -> POST /api/graves -> grave service -> SQLite
       -> profile Markdown
       -> optional best-effort requiem/image generation
       -> optional photo upload -> local file + vision description + memory row
```

The client owns an eight-step ritual. Grave creation is synchronous; optional media generation and photo upload are not part of the creation transaction.

### Summon and remember

```text
/summon -> session endpoint -> SQLite session row
message -> SSE endpoint -> ContextManager
        -> profile + persona skill + short/long memories
        -> Pi GhostAgent (maximum five tool turns)
        -> Markdown exchange files -> streamed reply -> optional TTS

promotion endpoint -> Markdown exchange files -> SQLite memory rows
```

Short-term exchanges live under `<RIP_DATA_DIR>/<grave>/sessions/<session>/memories/`. Promotion moves their content into the `memories` table and updates `MEMORY.md`. The current terminal does not expose promotion; it is an API capability.

### Dream

The dream service samples up to twenty recent long-term memories plus stored photo descriptions, submits an asynchronous `mmx video` task, and stores its task ID in SQLite. Only the per-dream detail endpoint polls MiniMax and persists completion or failure.

## Persistence Ownership

| Store | Owner | Content |
| --- | --- | --- |
| SQLite `graves` | grave/media/asset services | Identity, placement, voice, generated media metadata, photo metadata |
| SQLite `sessions` | session/promotion services | Conversation lifecycle |
| SQLite `memories` | asset/memory/promotion services | Promoted exchanges and image descriptions |
| SQLite `dreams` | dream service | Prompt, provider task, status, result URL, source IDs |
| Filesystem | `services/memory/files.ts`, asset, and media services | Profiles, session exchanges/summaries, memory index, uploads, generated audio |
| `skills/*/SKILL.md` | skill loader | Markdown injected verbatim as persona context; the current files mix authoring skills and runtime personas (LIM-13) |

Startup migrations create missing tables and add the four post-v0.3 grave media columns without resetting existing data. The schema has foreign keys enabled and uses WAL mode.

## Provider Boundaries

- Text conversation uses `@earendil-works/pi-agent-core` and `@earendil-works/pi-ai` with the `minimax-cn` provider and `MiniMax-M2.7`.
- Speech, image, music, video, and vision use argument-array `Bun.spawn` calls through `services/mmx.ts`.
- The mmx adapter applies timeouts, parses JSON at the boundary, classifies internal failures, and keeps raw provider output out of public errors.
- Route tests and unit tests use injected agents/executors. Live MiniMax calls are outside the normal quality gate.

## Verification

`bun run check` is the automated gate for three TypeScript projects, Bun tests, and a Vite production build. `bun run test:persistence` exercises process-restart persistence. `bun run test:visual` exercises seven deterministic WebGL UI states at desktop and mobile viewports.

This evidence protects current contracts; it does not prove production authentication, provider availability, media delivery, or operational recovery. Those gaps are tracked in [`known-limitations.md`](known-limitations.md).
