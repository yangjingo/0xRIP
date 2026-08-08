# Documentation

Each document has one owner role so current behavior, product intent, and future plans do not drift together.

| Document | Purpose | Update when |
| --- | --- | --- |
| [`../README.md`](../README.md) | Setup and first-run entry point | Commands or prerequisites change |
| [`story/story.md`](story/story.md) | Product promise, rituals, and boundaries | Product intent changes |
| [`ui/DESIGN.md`](ui/DESIGN.md) | Implementable visual and interaction rules | UI language changes |
| [`architecture.md`](architecture.md) | Current runtime, module, data, and provider architecture | Implementation boundaries or deployment change |
| [`known-limitations.md`](known-limitations.md) | Evidence-backed implementation defects and risks | A limitation is found, fixed, or reprioritized |
| [`roadmap.md`](roadmap.md) | Shipped capabilities, priorities, and known issues | Delivery status changes |
| [`refactor.md`](refactor.md) | Historical behavior-preserving migration decisions and compatibility gates | Compatibility or refactor decisions change |
| [`api/minimax.md`](api/minimax.md) | MiniMax runtime contracts and diagnostics | Provider integration changes |
| [`../CHANGELOG.md`](../CHANGELOG.md) | Version history | A release is cut |

## Maintenance Rules

- Describe a feature’s meaning in the product story, its appearance in the UI guide, and its status only in the roadmap.
- Describe the implementation as it exists in `architecture.md`; keep phase history and compatibility gates in `refactor.md`.
- Keep defect evidence in `known-limitations.md`; the roadmap carries only priority themes and links back.
- Use the product story’s `Grave`, `Soul`, `Persona`, `Ghost`, and `Presence` definitions consistently.
- Treat source code and `package.json` as authoritative for routes, schemas, and commands.
- Mark proposed behavior explicitly; do not write future concepts in the present tense.
- Prefer links to the owning document over copied sections or exhaustive inventories.
- Keep experiments, dated test output, and provider troubleshooting out of product documents.

Files under `skills/` are executable persona instructions, not general project documentation. Keep their detail close to the runtime behavior they control.
