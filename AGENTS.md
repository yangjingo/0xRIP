# Repository Guidelines

## Project Structure & Module Organization

0xRIP is a Bun/TypeScript app with a React/Three.js frontend. Shared schemas and commands live in `src/shared/`. Server composition lives in `src/server/index.ts` and `app.ts`; handlers are in `http/routes/`, workflows in `services/`, Pi/MiniMax logic in `agent/`, and SQLite ownership in `db/`. Client transport belongs in `src/client/api/`; UI, feature models, state, and hooks remain under `src/client/`. Personas are under `skills/`, tests under `tests/`, and notes under `docs/`.

## Build, Test, and Development Commands

- `bun install` installs dependencies from `package.json`.
- `bun run dev` starts the Bun API in watch mode on port 8000.
- `bun run web` starts the Vite frontend on port 5173; run it alongside the API.
- `bun run typecheck` checks browser, Bun server, and test TypeScript sources.
- `bun test` runs contract, unit, migration, Pi Agent, and architecture tests.
- `bun run test:visual` runs the TypeScript Playwright ritual matrix and refreshes reviewed screenshots.
- `bun run build` creates the production frontend in `dist/`.
- `bun run check` runs the complete local quality gate.

MiniMax-backed features also require `mmx-cli` authentication and appropriate values in `.env`. Never commit that file.

## Coding Style & Naming Conventions

Use strict TypeScript and ES modules. Follow the style of the file being edited: client files generally use two-space indentation and omit semicolons, while server files currently use semicolons. Use `PascalCase` for React components and types, `camelCase` for functions and variables, and lowercase descriptive filenames such as `grave.ts` or `suggestions.ts`. Keep domain behavior in services rather than expanding the HTTP router. Preserve the monochrome terminal design documented in `CLAUDE.md` and `docs/ui/DESIGN.md`.

## Testing Guidelines

Bun’s test runner is configured. Name tests `*.test.ts` or `*.test.tsx`, keep all test code in TypeScript under `tests/`, and use Pi’s faux provider or injected agents instead of live MiniMax calls. Changes to routes, commands, migrations, or adapters require matching contract tests.

## Active Refactor Constraint

Follow `docs/refactor.md` phase by phase. Preserve the listed terminal, HTTP, persistence, provider, and visual contracts; do not combine structural work with new commands, endpoints, database fields, providers, screens, or deferred rituals.

## Commit & Pull Request Guidelines

Use concise imperative subjects with prefixes such as `feat:`, `docs:`, `chore:`, or `refactor:`. Keep commits focused. Pull requests should explain behavior, list verification commands, link issues, and include screenshots for visible UI/3D changes. Call out schema, environment, or API-contract changes explicitly.
