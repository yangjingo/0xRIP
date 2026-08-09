# Documentation

| Document | Owns |
| --- | --- |
| [`../README.md`](../README.md) | Setup and first-run entry point |
| [`story/story.md`](story/story.md) | Product promise and boundaries |
| [`ui/DESIGN.md`](ui/DESIGN.md) | WebGL visual and interaction rules |
| [`architecture.md`](architecture.md) | Current runtime, data, Agent, and deployment architecture |
| [`agent-runtime.md`](agent-runtime.md) | Provider-neutral Pi Agent runtime and memory boundary |
| [`vercel-deployment.md`](vercel-deployment.md) | Vercel frontend release and Render API configuration runbook |
| [`free-demo-deployment.md`](free-demo-deployment.md) | Isolated Free Render/Postgres demo branch, limits, deployment, and teardown |
| [`roadmap.md`](roadmap.md) | Delivered foundation and next system milestones |
| [`known-limitations.md`](known-limitations.md) | Evidence-backed implementation risks |
| [`qa/visual-baseline.md`](qa/visual-baseline.md) | Deterministic visual verification |
| [`../CHANGELOG.md`](../CHANGELOG.md) | Historical release record |

## Maintenance rules

- Describe current implementation only in `architecture.md`; proposed work belongs in `roadmap.md`.
- Treat source code and `package.json` as authoritative for routes, schemas, commands, and prerequisites.
- Keep historical release facts in `CHANGELOG.md`; do not use them as current setup guidance.
- Files under `src/role/*/SKILL.md` initialize the bundled Role NPCs. Keep the catalog, startup seeds, Pi prompt loading, and Role tests synchronized.
- Do not add a phase diary or duplicate compatibility document. Tests own executable contracts.
