# Behavior-Preserving Refactor Record

Status: implemented. This is the historical migration record and compatibility contract, not the current architecture reference. See [`architecture.md`](architecture.md) for the deployed structure and [`known-limitations.md`](known-limitations.md) for remaining defects. Automated verification is maintained by `bun run check`. A later product-authorized change consolidated the visible terminal into the existing Three.js/WebGL canvas without changing the command, HTTP, or persistence contracts recorded here.

## Decision

Refactor 0xRIP around its existing narrative arc:

```text
ARRIVE -> BURY -> SUMMON -> DREAM -> LEAVE CHANNEL
                    |
                 REMEMBER
                    |
              NEXT ARRIVAL
```

This is not a forced state machine. `REMEMBER` is background continuity, and existing graves may be summoned or asked to dream directly.

Keep the Bun/React monorepo, MiniMax integration, SQLite data, persona skills, terminal commands, HTTP contracts, and monochrome 3D language. Replace large mixed-responsibility files with a small set of explicit boundaries. Work phase by phase; every phase must leave the application runnable.

## Why the Refactor Was Needed

The observations in this section record the pre-refactor baseline; they are retained as rationale for the resulting boundaries and do not describe current files.

The current implementation proves the experience, but its boundaries no longer match the product:

- `src/server/index.ts` owns HTTP parsing, routing, persistence queries, agent orchestration, media jobs, and response formatting.
- `src/client/components/ui/terminal.tsx` owns command parsing, burial state, chat streaming, dream requests, audio triggers, scrolling, and rendering.
- The frontend duplicates the server’s `Grave` wire type.
- Database ownership is split between Drizzle schema declarations and raw startup SQL/migrations.
- Client requests repeat a hard-coded API origin and parse responses locally.
- There is no test command, type-check script, or clean TypeScript baseline.

These are cohesion and verification problems, not reasons to change the product.

## Goals

- Make each module answer one product or infrastructure question.
- Establish one shared contract for commands and API-facing types.
- Make existing flows testable without real MiniMax calls or browser rendering.
- Preserve local data and every public behavior during migration.
- Keep entry points small enough to reveal system composition at a glance.

## Non-Goals

- No new terminal commands, API endpoints, database columns, providers, or screens.
- No voice cloning, `/mourn`, `/decay`, social graves, scheduled dreams, or new media previews.
- No framework migration, design refresh, generalized plugin system, or speculative abstraction.
- No rewriting generated persona skills or changing memory semantics.
- No destructive database reset or incompatible response rename.

## Compatibility Invariants

| Surface | Must remain stable |
| --- | --- |
| Terminal | `/bury`, `/summon`, `/dream`, `/dreams`, `/list`, `/help`, `/clear`, `/quit`; current outcomes, ritual states, and keyboard behavior. Copy changes require separate story review |
| HTTP | Existing route paths, methods, status codes, JSON field names, and SSE event payloads |
| Persistence | Existing `.rip/0xrip.db`, tables, profile/session files, generated-media paths, and stored rows |
| AI/media | `MiniMax-M2.7` text flow and the current five `mmx` adapters |
| Visual | One terminal, monochrome palette, grave selection, camera focus, streaming and audio states |
| Privacy | `.env`, `.rip/`, and generated media remain uncommitted |

Phase 0 must turn this table into executable baseline artifacts; prose alone is not compatibility evidence.

## Target Boundaries

Use the following shape as a direction, not a mandate to create empty layers:

```text
src/
  shared/                 API-facing types and command definitions
  server/
    index.ts              process startup only
    app.ts                dependency composition and request entry
    http/                 response helpers and route groups
    services/             grave, session, memory, summon, dream workflows
    agent/                prompt, context, loop, and tools
    db/                   schema, migrations, and repository access
  client/
    app.tsx               world shell and startup loading
    api/                  typed HTTP and SSE client
    features/terminal/    WebGL terminal texture, command dispatch, line model
    features/burial/      existing burial state and effects
    features/summon/      existing session and streaming flow
    features/dreams/      existing submit/list flow
    components/canvas/    Three.js scene composition
    store/                shared client state only
```

Prefer functions and feature modules over classes. Create a boundary only when code crosses it in the current product.

### Dependency rules

- `shared/` depends on no client or server module.
- `shared/contracts/` owns API-facing TypeScript types and reusable Zod schemas; database rows remain server-only.
- Client features call `client/api/`; they do not build URLs or parse provider payloads.
- HTTP routes validate transport input and call services; they do not query tables or spawn `mmx` directly.
- Services express workflows and depend on feature-local repository or provider ports, not Bun request objects.
- Database and MiniMax modules implement those interfaces and never import UI or HTTP code.
- The process entry point composes dependencies; it contains no product decisions.
- A Bun architecture test rejects forbidden imports (`shared -> client/server`, `route -> db/provider`, and any client module outside `client/api/` using raw `fetch`) and cycles across these boundaries.

## Baseline Artifacts

Phase 0 creates and reviews these artifacts before structural changes. Disposable in-memory and temporary-directory fixtures are preferred over committed SQLite binaries:

| Artifact | Required content |
| --- | --- |
| `tests/contracts/routes.test.ts` | Every current method/path, validation failure, status code, JSON field, and SSE event shape |
| `tests/contracts/commands.test.ts` | Allowed command modes, parsing, help, suggestions, keyboard actions, and `/quit` effects |
| `tests/unit/migrations.test.ts` | An in-memory pre-refactor schema with a retained legacy grave and additive-column assertions |
| `tests/unit/memory.test.ts` | A disposable short-term session exercising the existing Markdown storage and promotion format |
| `docs/qa/visual-baseline.md` | Seed data, steps, and expected states for arrival, selection, burial, summon, speaking, dream, and quit |
| `tests/visual/baseline/` | Screenshots at `1440x900` and `390x844`, with animations paused and deterministic fixture text |

Visual comparison is human-reviewed during the refactor unless a screenshot tool is deliberately adopted. Layout must retain hierarchy and interaction access; provider-generated text and animated pixels are excluded from exact comparison. The reviewer, date, result, and accepted differences are recorded in `docs/qa/visual-baseline.md` at each visual phase gate.

## Migration Phases

### Phase 0 — Freeze and characterize

- First capture the current command, HTTP/SSE, data, and visual behavior; do not fix or move code before the corresponding characterization evidence exists.
- Then fix the two current client type errors and prove that rendered output and public contracts remain unchanged.
- Add `typecheck`, `build`, and `test` scripts using TypeScript, Vite, and Bun’s test runner.
- Capture command parsing, row-to-wire mapping, route errors, SSE payloads, and migration behavior with focused tests.
- Create every artifact in **Baseline Artifacts**, including fixed-view screenshots and review instructions.

Exit: type-check, tests, and production build pass; every compatibility invariant has at least one named baseline assertion before structural moves begin.

### Phase 1 — Establish shared contracts

- Move API-facing types and reusable runtime schemas into `src/shared/contracts/`; keep database row types server-only.
- Define the command list once and reuse it for help, suggestions, and dispatch validation.
- Add one client API module for base URL, JSON errors, multipart upload, and SSE parsing.

Exit: no duplicated `Grave` shape, command inventory, or raw API origin in components; architecture tests reject forbidden dependency directions.

### Phase 2 — Split the server by workflow

- Reduce `index.ts` to environment loading, directory initialization, dependency composition, and `Bun.serve`.
- Group route handlers into graves, summon/memory, dreams, and media.
- Move orchestration out of handlers into existing workflow services; keep adapters at the edges.
- Give schema creation and migrations one owner while preserving all existing data.

Exit: route contract tests pass unchanged, no route handler performs raw provider or SQL orchestration, and the pre-refactor database/file fixture reopens without schema reset or data loss.

### Phase 3 — Split the terminal by ritual

- Keep `Terminal` as the rendered shell; extract command dispatch and line formatting.
- Isolate burial, summon/SSE, and dream state/effects into feature hooks or reducers.
- Keep audio behind the existing sound boundary and global store limited to cross-scene state.

Exit: the terminal component coordinates feature results but does not perform `fetch`, parse SSE, or own every ritual transition.

### Phase 4 — Consolidate infrastructure

- Normalize `mmx` success/error parsing in one adapter contract.
- Centralize runtime paths and make `.rip/` initialization explicit.
- Remove obsolete helpers, duplicated types, dead state, and comments made false by the new structure.

Use one internal failure shape: `{ code, operation, message, cause? }`, where `code` is one of `binary_missing`, `auth`, `quota`, `timeout`, `process_failed`, `invalid_response`, or `filesystem`. `cause` is a redacted diagnostic summary: it must exclude credentials, prompts, memories, environment dumps, and raw provider output, and it must never be serialized into public HTTP, SSE, or terminal responses. Adapter tests must assert the code for missing binaries, non-zero exits, timeouts, malformed JSON, quota/auth output, and missing paths.

Exit: every listed failure maps to the documented internal code without changing public status codes, response fields, SSE events, or terminal behavior.

### Phase 5 — Final verification

- Run automated checks and the visual baseline against every preserved command.
- Verify an existing database opens without reset and old graves still load.
- Re-read README, architecture, UI, MiniMax, and roadmap documents against the final tree.

Exit: every invariant above has direct evidence and no deferred feature entered the diff.

## Verification Matrix

| Risk | Evidence required |
| --- | --- |
| Command drift | Unit tests for parse, suggestions, help, and dispatch |
| API drift | Request/response tests for each route group, including failures |
| Streaming drift | Golden SSE event and cancellation tests with a fake agent |
| Data loss | Migration fixture copied from the pre-refactor schema and reopened after startup |
| Provider coupling | Fake `mmx` runner tests for success, malformed JSON, timeout, and non-zero exit |
| Visual regression | Stable screenshots or a recorded manual checklist at desktop and narrow widths |
| Scope creep | Final diff audit against Non-Goals and Compatibility Invariants |

## Working Rules

- One phase per reviewable change; do not mix moves with behavior changes.
- Move first, rename second, simplify third. Keep each step independently verifiable.
- Add a characterization test before touching behavior that is unclear.
- Preserve user data by default; test migrations on copies, never on the active `.rip/` database.
- If an inconsistency is discovered, preserve current behavior by default and record the evidence and decision in this document. Any behavior or story change requires explicit product-owner approval and a separate post-refactor roadmap item.

## Completion Criteria

The refactor is complete when all phases pass, public behavior and stored data remain compatible, entry points contain composition rather than business logic, existing rituals have isolated testable workflows, and the primary story can be traced directly from product documentation to code modules without adding functionality.
