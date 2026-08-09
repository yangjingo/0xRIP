# Known Implementation Limitations

Updated 2026-08-09. This register describes current code, not desired scope.

| ID | Priority | Current limitation | Direction |
| --- | --- | --- | --- |
| LIM-01 | Critical | The API has no authentication or authorization and returns wildcard CORS. Public clients can read or mutate durable identities and conversations. | Add identity/ownership checks, restricted origins, and quotas before public deployment. |
| LIM-02 | High | Caller-provided `session_id` values are not verified against the selected identity before filesystem path construction. | Validate the generated ID format, resolve paths inside `RIP_DATA_DIR`, and verify session ownership in PostgreSQL. |
| LIM-03 | High | Promotion removes short-term Markdown before PostgreSQL insertion completes. | Insert transactionally, then remove source files through a recoverable journal. |
| LIM-04 | High | Identity deletion does not fully own legacy dream rows or filesystem uploads. | Define one audited cascade across PostgreSQL and files. |
| LIM-05 | Medium | Uploaded files have no byte limit, MIME allowlist, decoded-image check, or per-identity quota. | Reject invalid/oversized input before writing. |
| LIM-06 | Medium | Evolving memory is selected by update recency, not semantic relevance. It keeps only the latest value and version count, without revision evidence, contradiction handling, or confidence decay. | Add retrieval, revision history, provenance, consolidation, and correction tests. |
| LIM-07 | Medium | The Agent decides when to call `evolve_memory`; there is no policy evaluation showing that it stores stable facts and avoids secrets/transient chatter reliably. | Build multi-session behavioral evaluations and an inspect/correct workflow. |
| LIM-08 | Medium | The fixed orthographic memorial is an authored 3D region, not yet a navigable or streamed open world. NPC motion is local animation rather than world simulation. | Add navigation, region boundaries, world events, perception, and performance budgets incrementally. |
| LIM-09 | Medium | Bundled `src/role/*/SKILL.md` files are injected as guarded Pi context, but several remain verbose authoring workflows with references to unavailable CLI/file tools. | Compile each Skill into a minimal validated conversational Role schema while keeping the source file as provenance. |
| LIM-10 | Medium | The WebGL canvas has an application label, but commands, output lines, and spatial targets lack a detailed semantic accessibility tree. | Mirror state/actions into a deliberately non-visual accessibility layer. |
| LIM-11 | Medium | Startup applies idempotent PostgreSQL DDL without a version ledger or advisory lock. | Add ordered migration files, a migration ledger, and a deployment-safe lock. |
| LIM-12 | Low | Legacy media/dream routes and database fields remain even though the provider was removed; valid generation calls now return `503`. | Remove the deprecated surface in a versioned contract change or attach a future provider-neutral adapter by explicit decision. |
| LIM-13 | Low | Operational output has no request IDs, structured redacted logs, metrics, or storage health signals. | Add correlation, latency/error metrics, and disk/database health checks. |
| LIM-14 | High | Render Free preserves PostgreSQL rows but loses profiles, uploads, short-term exchanges, and summaries stored on its ephemeral filesystem; the Free database also expires after 30 days. | Keep the branch demo-only; use the paid `main` design or migrate all file-owned state to durable storage before production. |

Address LIM-01 through LIM-04 and LIM-14 before uncontrolled deployment. Memory quality and world expansion should advance together after those data-safety boundaries are in place.
