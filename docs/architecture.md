# Current Architecture

Updated 2026-08-09. This document describes branch `demo/free-postgres`, where 0xRIP uses a PostgreSQL-compatible storage boundary for a no-card demo. The `main` branch retains the production-oriented SQLite and persistent-disk design.

## System context

```text
Browser: React + Three.js / React Three Fiber
  one WebGL canvas: world + NPCs + CanvasTexture command surface
                         |
                         | JSON, multipart, SSE
                         v
Bun HTTP API ----> Pi Agent ----> configured text-model provider
     |
     +----> PostgreSQL: identities, sessions, episodes, evolving memory
     +----> files: profiles, session exchanges, uploaded examples
```

The frontend is stateless across reloads except for API-loaded data. The backend owns durable state and provider credentials. Inference is remote. Local development uses file-backed PGlite; Render uses managed Postgres through `DATABASE_URL`.

## Runtime composition

- `src/server/index.ts` starts `Bun.serve`, initializes persisted identities, and imports the HTTP composition root.
- `src/server/app.ts` creates the Pi Agent and dispatches injectable route groups.
- `src/server/agent/loop.ts` owns the bounded Pi loop and provider runtime.
- `src/server/agent/context.ts` assembles the selected Role Skill, profile, episodic memory, evolving memory, and session history.
- `src/role/catalog.ts` owns the 12 stable bundled NPC identities; `src/role/*/SKILL.md` owns their initialization context.
- `src/server/services/memory/` separates filesystem episodes, promoted PostgreSQL episodes, and versioned semantic evolution.
- `src/client/app.tsx` mounts one orthographic React Three Fiber canvas.
- `render.yaml` starts `bun run start` directly on a Free web instance and injects `DATABASE_URL` from a Free Render Postgres database.

There is no CLI authentication launcher and no subprocess media provider.

## 3D world boundary

`components/canvas/scene.tsx` composes the impossible monument, authored shrines, grave-backed Agent NPCs, presence effects, lighting, fog, shadows, and post-processing. `world-layout.ts` maps durable identities to world positions. `agent-npc.tsx` owns movement and spatial pointer selection.

`components/canvas/world-camera.tsx` owns one controlled orthographic `CameraControls` instance. Pointer drag rotates the world; wheel and two-finger gestures dolly toward the cursor. Polar angle and zoom stay within desktop/portrait bounds. At control rest, `camera-model.ts` can snap the azimuth to one of four authored isometric headings, exposing an explicit `ALIGN` state for screen-space bridge and stair illusions. `R` and the CanvasTexture `RESET VIEW` control restore the canonical 45-degree view. Camera readout is mirrored into the client store for the WebGL HUD and test seam; opening the terminal disables the controls and routes wheel input to terminal history instead.

`features/terminal/webgl-terminal.tsx` renders the command/readout plane inside that same WebGL context. `terminal-texture.ts` paints state into a high-DPI Three.js `CanvasTexture`; there is no visible HTML overlay. The controller owns an explicit `panelOpen` state: arrival renders only a bottom shortcut, an Agent pointer event opens the primary conversation, slash input opens the system console, and `/quit` or `/clear` hides the panel again. `/talk` and `/collab` are available only after that spatial primary link and compose three bounded turns across the existing per-identity SSE channels. `features/terminal/tty.ts` supplies canonical line discipline: cursor-aware insertion/deletion, readline movement, history/search, kill/yank, interrupt, EOF, completion, paste, and scroll behavior. Browser events are input adapters; accepted strokes drive synthesized switch audio, a short GPU recoil/warmth response, and optional device vibration.

The terminal hot path is frame-coalesced. Multiple React changes within one browser frame produce one CanvasTexture paint/upload; key recoil and color warmth run as a GPU mesh transform without repainting the texture. Hidden terminals have no cursor/status redraw loop, visible idle terminals refresh at 2 FPS for the block cursor, and busy/speaking indicators are capped at 8 FPS. SSE deltas are combined into 32 ms display frames and flushed synchronously at turn boundaries, while visible scrollback is capped at 400 recent logical lines. Key transient audio buffers are generated once per strike type and reused.

The current authored region is inspectable but not yet a streamed or freely traversable world. Controlled orbit/zoom is an observation layer; region loading, avatar navigation, world events, and perception are roadmap work.

## Evolving Agent boundary

One `RoleAgent` class implements the Pi Agent architecture. Each chat call scopes it to a durable identity and exposes one default tool:

```text
evolve_memory(key, content, confidence)
```

The tool writes `agent_memories`. `(grave_id, memory_key)` is unique. A new key creates version 1; reusing the key updates content/confidence and increments the version. This makes semantic understanding revisable while preserving one current value and an explicit revision count.

Context currently combines:

- up to 24 recently updated semantic memories;
- up to 40 promoted episodic memories;
- up to 10 current-session turns;
- identity profile, photo metadata, and the selected bundled Role Skill.

The Pi loop is limited to five tool turns. Its native `message_update` / `text_delta` events pass directly through SSE to the selected Agent's terminal, while only the completed reply is persisted. A provider failure does not persist a false response. The current default is Pi's native `minimax-cn/MiniMax-M2.7` provider. `PI_PROVIDER`, `PI_MODEL`, and `PI_API_KEY` select inference explicitly; an existing MiniMax Anthropic-compatible `ANTHROPIC_BASE_URL`/`ANTHROPIC_API_KEY` pair is recognized when `PI_PROVIDER` is absent. None of these variables are Agent identity.

Multi-Agent dialogue is orchestration, not a second intelligence layer. The client runs a primary opening, peer response, and primary synthesis sequentially through the same route and bounded Pi loop. Each response remains attributable to one stable grave ID, uses that identity's Role and memory, and can be cancelled through the ordinary chat abort path.

## Persistence

| Store | Purpose |
| --- | --- |
| `graves` | Durable identity, placement, and compatibility metadata |
| `sessions` | Conversation lifecycle |
| `memories` | Promoted episodic exchanges and uploaded-file notes |
| `agent_memories` | Versioned semantic understanding owned by the Agent system |
| `dreams` | Legacy compatibility rows; no default generation provider |
| `<RIP_DATA_DIR>/<id>/` | Profile, short-term exchanges, summaries, memory index, uploads; ephemeral on Render Free |

The server uses PostgreSQL DDL and foreign keys. Startup migrations are additive and create `agent_memories` without resetting existing data. PGlite provides the same schema locally; `postgres.js` owns remote Render connections.

## Bundled Roles

Startup discovers `src/role/*/SKILL.md` and idempotently ensures one PostgreSQL identity per catalog entry. Existing identities and memories are preserved; the legacy Satoshi identity is bound to the `immortal` Role. The React scene maps every returned identity to one `AgentNpc`. Clicking that NPC opens the terminal channel, and `ContextManager` injects only its selected Skill into the shared Pi Agent loop. `/api/roles` exposes discovery metadata; `/api/skills` remains a compatibility alias.

## Compatibility surfaces

Grave, summon, media, and dream routes remain registered. Default image, speech, music, video, vision, and dream generation are deliberately unavailable. Valid generation requests return `503`; injected route fixtures keep wire validation testable without implying a configured provider.

## Verification

- `bun run check`: client/server/test types, Bun tests, production build.
- `bun run test:persistence`: the local PostgreSQL-compatible store survives API restart.
- `bun run test:visual`: deterministic WebGL states at desktop and mobile sizes.
- Pi unit tests use the faux provider and injected tools; migration tests verify legacy data plus the evolving-memory table.

See [Known Limitations](known-limitations.md) for gaps between this foundation and the intended open-world/evolving-Agent product.
