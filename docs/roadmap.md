# Roadmap

Updated 2026-08-09. Product priority is the intersection of a spatial 3D world and a continuously evolving Agent.

## Delivered foundation

- One Three.js/WebGL surface with an authored impossible memorial, spatial Agent NPCs, selection, atmosphere, and CanvasTexture interaction.
- Controlled orthographic inspection with bounded rotate/zoom, cursor-focused detail viewing, authored isometric `ALIGN` snaps, and terminal-safe camera locking.
- Bun API with typed transport, SSE chat, PostgreSQL-compatible persistence, and restart verification on the free demo branch.
- One bounded Pi Agent architecture with a replaceable text-model provider.
- Short-term session episodes, promoted long-term episodes, and versioned semantic memory through `evolve_memory`.
- Twelve bundled `src/role/` Skills, each seeded as a stable NPC and loaded into Pi context on selection.
- Removal of the CLI-backed media/tool runtime and its authentication/deployment state.

## Next: make memory genuinely evolutionary

1. Add relevance retrieval so context is selected by the current situation rather than update recency alone.
2. Record revision history and evidence links instead of storing only the latest value plus version count.
3. Add consolidation, contradiction detection, confidence decay, and explicit user correction.
4. Expose an authenticated memory-inspection and correction surface.
5. Evaluate evolution quality with repeatable multi-session scenarios, not only tool-call unit tests.

## Next: grow the world into an open system

1. Add avatar/world navigation and spatial boundaries beyond the current inspectable memorial region.
2. Partition the world into loadable regions with stable identity placement.
3. Define provider-neutral world events and Agent perception inputs.
4. Let Agents form spatial routines without creating a second inference runtime per NPC.
5. Add performance budgets for draw calls, memory, region loading, and low-end devices.

## Product integration milestone

World events should become memory evidence, and evolved memory should alter future world behavior. The first complete milestone is one testable loop:

```text
visitor action -> world event -> Agent perception -> memory revision
      -> later encounter -> changed response or spatial behavior
```

## Supporting hardening

- Authentication, ownership, restricted CORS, and quotas.
- Safe session identifiers and transactional memory promotion.
- Audited identity deletion and file cleanup.
- Compile verbose bundled Skills into a smaller validated Role runtime schema.
- WebGL accessibility tree and operational telemetry.

Legacy media/dream compatibility routes are not roadmap priorities. A future multimodal provider requires a separate product decision and provider-neutral adapter.
