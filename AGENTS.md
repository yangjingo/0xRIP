# Repository Guidelines

## Project Structure & Module Organization

0xRIP is a Bun/TypeScript application with a React Three.js/WebGL frontend. Shared schemas and commands live in `src/shared/`. Bundled Role definitions and their `SKILL.md` initialization contexts live in `src/role/`. Server composition lives in `src/server/index.ts` and `app.ts`; HTTP handlers are in `http/routes/`, workflows in `services/`, the Pi Agent in `agent/`, and SQLite ownership in `db/`. Client transport belongs in `src/client/api/`; client UI, feature models, state, and hooks stay under `src/client/`. Tests are under `tests/`, and maintained notes under `docs/`.

## Build, Test, and Development Commands

- `bun install` installs dependencies.
- `bun run dev` starts the Bun API in watch mode on port 8000.
- `bun run web` starts Vite on port 5173; run it alongside the API.
- `bun run typecheck` checks client, server, and test TypeScript.
- `bun test` runs contract, unit, migration, Pi Agent, and architecture tests.
- `bun run test:visual` verifies the WebGL state matrix.
- `bun run build` creates the frontend in `dist/`.
- `bun run check` runs the complete local quality gate.

Text inference uses `PI_PROVIDER`, `PI_MODEL`, and `PI_API_KEY` from `.env`. Never commit `.env` or `.rip/`.

## Product Boundaries

The two primary systems are the Three.js open-world foundation and one continuously evolving Pi Agent architecture. Each bundled `src/role/*/SKILL.md` initializes one default NPC through a stable catalog ID. Durable identity and semantic memory belong in SQLite and must remain model-provider independent; a Role Skill supplies behavioral context but never owns memory.

Legacy media/dream endpoints are compatibility-only and currently return an explicit unavailable response. Do not add provider-specific media behavior without a new product decision and adapter contract.

## Coding Style & Testing

Use strict TypeScript and ES modules. Follow the edited file’s style: client files generally use two-space indentation without semicolons; server files currently use semicolons. Use `PascalCase` for components and types, `camelCase` for functions and variables, and lowercase descriptive filenames. Keep domain behavior in services rather than HTTP routes. Preserve the visual system in `docs/ui/DESIGN.md`.

Name tests `*.test.ts` or `*.test.tsx` under `tests/`. Use Pi’s faux provider or injected agents instead of live calls. Route, command, migration, memory, or adapter changes require matching tests.

## Commit & Pull Request Guidelines

Use concise imperative subjects with prefixes such as `feat:`, `docs:`, `chore:`, or `refactor:`. Keep commits focused. Pull requests should explain behavior, list verification commands, link issues, and include screenshots for visible 3D changes. Call out schema, environment, or API-contract changes explicitly.
