# 0xRIP Roadmap

Updated 2026-08-08. The behavior-preserving architecture pass in the [refactor record](refactor.md) is implemented. The current priority is production hardening based on the [known limitations register](known-limitations.md).

## Shipped Product Surface

- `BURY`: terminal grave creation with identity, persona, optional photo upload, system voice choice, and generated requiem or portrait requests.
- `SUMMON`: selected-grave focus, streaming MiniMax conversation, speech, ambience, and requiem playback.
- `REMEMBER`: background session files plus API-accessible summaries and promotion into SQLite; there is no terminal memory command.
- `DREAM`: asynchronous memory-to-video submission, status retrieval, and listing.
- Supporting commands: `/list`, `/help`, `/clear`, and `/quit`.
- Supporting platform: Bun HTTP API, Zod contracts, Drizzle/SQLite, five `mmx` media adapters, React Three Fiber world, and local `.rip/` data.

## Completed Architecture Pass

1. Shared wire schemas, command definitions, and a typed client transport boundary.
2. Thin process/app composition with grave, summon, dream, and media route groups.
3. Pi SDK Agent Loop with MiniMax M2.7, five mmx tools, injectable runtime, and deterministic faux-provider tests.
4. Isolated burial model, runtime paths, database migrations, and classified mmx failures.
5. Contract, SSE, architecture, migration, and adapter tests plus a production check command.

Detailed invariants, target boundaries, phase gates, and risk controls are defined in [`refactor.md`](refactor.md).

## Frozen During Refactor

The following previously discussed work is explicitly deferred:

- voice recording and cloning;
- `/mourn` and `/decay`;
- richer photo or generated-media previews;
- scheduled or autonomous dreams;
- social relationships between graves and visitor witnesses;
- new rituals, providers, persistence models, or visual systems.

Deferral is not cancellation. These ideas return to prioritization only after the existing story is coherent, testable, and stable.

## Verification Evidence

| Area | Current evidence | Refactor phase |
| --- | --- | --- |
| Client and server types | `bun run typecheck` |
| Route and SSE contracts | `tests/contracts/routes.test.ts` |
| Commands and burial | `tests/contracts/commands.test.ts`, `tests/unit/burial.test.ts` |
| Pi agent/tool loop | `tests/unit/pi-agent.test.ts` |
| Data compatibility | `tests/unit/migrations.test.ts` |
| Dependency boundaries | `tests/architecture/boundaries.test.ts` |
| Visual review | `docs/qa/visual-baseline.md` |

## Current Hardening Order

1. Protect the public API with authentication, authorization, quotas, and restricted CORS.
2. Replace filesystem paths in wire responses with an authenticated media-delivery boundary.
3. Validate session ownership/path components and make promotion/deletion data-safe.
4. Make media/dream jobs durable and observable, then expand staging verification.

Evidence, impact, and remediation boundaries are maintained in [`known-limitations.md`](known-limitations.md), not duplicated here.

## Definition of Done

No phase is complete merely because files moved. It must pass its stated exit gate, preserve the compatibility invariants, and leave the app runnable. The full refactor ends only when automated checks pass, an existing `.rip/` dataset reopens unchanged, every current terminal flow is verified, and a scope audit confirms that no deferred feature was added.
