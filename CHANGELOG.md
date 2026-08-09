# Changelog

## Unreleased

## v0.4.0 — 2026-08-09

### Architecture and deployment
- Moved bundled Skills into `src/role/`, added a stable 12-Role catalog, and idempotently materialized every Role as a default NPC whose Skill initializes the shared Pi Agent context.
- Modularized the Bun API into composition, route, service, agent, database, and runtime-path boundaries.
- Split shared wire contracts by domain and separated filesystem memory work from SQLite long-term storage.
- Centralized terminal commands, client transport, runtime IDs, and ritual feature hooks.
- Added persistent Render deployment and restart-persistence verification.
- Removed the legacy CLI authentication launcher, provider state, subprocess adapters, and five media tools.
- Added provider-independent, versioned SQLite memory plus the Pi Agent `evolve_memory` tool.
- Added contract, architecture, migration, adapter, Pi agent, and deterministic visual tests.

### WebGL interface
- Moved every visible terminal, command suggestion, signal, and ritual marker into a Three.js CanvasTexture HUD.
- Reduced the browser surface to one WebGL canvas while preserving keyboard, paste, scroll, grave selection, streaming, audio, and file-picking workflows.
- Removed the obsolete DOM terminal, Tailwind/PostCSS toolchain, and Framer Motion dependency.
- Reframed the world as an original fixed-view impossible memorial with orthographic geometry, aligned bridge illusions, authored shrines, and a stone/void/rust-signal palette.
- Added one roaming, selectable Agent NPC per Grave; empty `Enter` links a selected NPC to the existing Pi-powered summon channel.

### Documentation cleanup
- Added a current-state architecture reference and an evidence-backed implementation limitation register.
- Removed the repository-level `CLAUDE.md` and consolidated current design guidance in `docs/ui/DESIGN.md`.
- Removed the unmaintained v0.3 presentation deck and its unused legacy logo asset.
- Removed stale skill-loader mappings/comments and made the persistence smoke test proxy-safe with actionable child-process diagnostics.
- Removed the obsolete refactor diary; bundled Skills now serve as Role initialization contexts under `src/role/`.

## v0.3.0 — 2026-05-23

### Merged
- Single project root: `src/server/` + `src/client/` under one `package.json`
- One `bun install`, two commands: `bun run dev` (API) + `bun run web` (frontend)
- All filenames lowercased: `scene.tsx`, `terminal.tsx`, `store.ts`, `sound.ts`

### Trimmed
- Removed 4 unused components (ChatView, SheikahPanel, BuryWizard, Timeline)
- Removed 22 outdated docs (Monument Valley UX, verbose API references, legacy TODOs)
- Removed 3 stale root files (run_dev.py, GEMINI.md, AGENTS.md)
- Skills cleaned to SKILL.md only (removed tools/prompts/docs subdirectories)
- Removed ESLint, unused assets, empty dirs

### Architecture
- Frontend: 10 source files (was 14)
- Backend: 18 source files
- Docs: 2 files (was 22)
- Single `Terminal.tsx` replaces 4 UI components

---

## v0.2.0 — 2026-05-22

### Theme
- Switched to pure monochrome ASCII terminal aesthetic (black `#000`, white `#fff`)
- JetBrains Mono everywhere, no serif, no colors, no shadows
- CRT scanline overlay removed

### Terminal
- `/` slash command palette with arrow-key navigation and autocomplete
- `/summon <id>` shows grave suggestions filtered by ID or name
- Ghost replies stream character-by-character via SSE
- Ambient drone audio on summon (Web Audio API), fades out on `/quit`
- Ora spinner during thinking state
- TTS playback of ghost replies via the then-current speech provider
- Typing sound effects (key click, enter thock)

### Backend
- Full Grave CRUD (GET/PUT/DELETE `/api/graves/:id`)
- SSE streaming endpoint (`/api/summon/:id/chat/stream`)
- Skill loader (`services/skills.ts`) — scans `skills/` for SKILL.md frontmatter
- Skill persona injection into ghost system prompt
- Memory summarization (`generateSessionSummary`), capacity limit (500/grave)
- Profile read/write endpoints
- Database migration: `skill_type` column added to graves

### Fixes
- DB path: `join()` replaces fragile regex on Windows
- Provider base URL override from the system environment
- Provider CLI installed and authenticated for TTS/image/music/video

---

## v0.1.0 — 2026-05-21

### Backend (TypeScript + Bun)
- Bun.serve() HTTP server with 19 REST endpoints
- GhostAgent: provider-backed tool-use loop
- Five legacy CLI tools: image, music, video, speech, vision
- ContextManager: memory injection + sliding window (10 turns)
- Dual memory: .rip/ filesystem (short-term) + SQLite (long-term)
- Drizzle ORM schema: graves, sessions, memories
- Zod runtime validation

### Frontend (React + R3F)
- 3D graveyard with dark monolith tombstones
- Floating ghost with white emissive glow
- Wireframe grid floor, Bloom post-processing
- CameraControls with smooth focus on grave selection
- SheikahPanel: bottom panel with grave list, details, actions
- ChatView: right sidebar ghost chat
- BuryWizard: 4-step burial modal
- Zustand global state
- Tailwind CSS

### Skills
- 13 persona skills imported from Claude Code collection
