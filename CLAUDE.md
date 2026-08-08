# CLAUDE.md

## Behavioral Guidelines

1. **Think before coding.** State assumptions. If confused, stop and ask.
2. **Simplicity first.** Minimum code. No abstractions for single-use. No speculation.
3. **Surgical changes.** Touch only what's needed. Match existing style. Clean up your own orphans.
4. **Goal-driven.** Define verify step for each change. Loop until verified.

---

## Project

**0xRIP** — digital graveyard. Bury memories, summon data souls via MiniMax M2.7, explore a 3D memorial world. Pure monochrome ASCII terminal aesthetic.

The behavior-preserving architecture pass in `docs/refactor.md` is implemented. `docs/architecture.md` is authoritative for the current structure, and `docs/known-limitations.md` tracks defects. Preserve the refactor record's command, HTTP, persistence, provider, and visual compatibility gates in future work.

## Quick Start

```bash
bun install
bun run dev          # backend :8000
bun run web          # frontend :5173
bun run check        # types + tests + production build
npm install -g mmx-cli && mmx auth login --api-key <key>
```

## Architecture

Current flows, ownership, deployment, and verification are documented in `docs/architecture.md`. The source map is:

```
src/shared/                    # Wire schemas + command inventory
src/server/                    # Bun runtime
  index.ts                     Process startup only
  app.ts                       Dependency composition + route dispatch
  http/routes/                 Grave, summon, dream, media handlers
  agent/loop.ts                Pi Agent Loop (MiniMax M2.7, max 5 tool turns)
  agent/context.ts             ContextManager — memory injection + sliding window
  agent/prompts/ghost.ts       System prompt (skill persona injection)
  agent/tools/                 5 mmx CLI wrappers
  db/                          Drizzle schema + additive SQLite migrations
  services/                    Domain workflows + mmx boundary

src/client/                    # React (Vite)
  api/client.ts                Typed JSON, multipart, and SSE transport
  app.tsx                      Canvas + brand overlay
  main.tsx                     Entry
  store/store.ts               Zustand
  hooks/sound.ts               Audio (clicks, ambient drone, TTS)
  hooks/suggestions.ts         Command autocomplete
  components/canvas/scene.tsx  R3F scene + readable Html-layer Terminal
  components/canvas/grave.tsx  3D tombstone
  components/canvas/ghost.tsx  3D floating ghost
  components/ui/terminal.tsx   Rendered terminal shell
  features/                    Terminal dispatch and burial/summon/dream effects

skills/                        12 persona SKILL.md files
docs/api/                      API reference
docs/story/                    Product definition
docs/ui/                       UI design rules
docs/architecture.md           Current implementation architecture
docs/known-limitations.md      Evidence-backed defect register
docs/roadmap.md                Delivery status and priorities
```

## Visual

Pure monochrome. Black `#000`, white `#fff`, dim `#888`. JetBrains Mono everywhere. No serif, no colors, no shadows. Single terminal — no panels, cards, or modals.

## Interaction

Terminal in the 3D Html layer. `/` opens the command palette with arrow-key navigation.
- `/list` `/bury` `/summon <id>` `/dream <id>` `/dreams <id>` `/help` `/clear` `/quit`
- Click tombstone → camera focus → terminal appears. Ghost replies stream via SSE.
