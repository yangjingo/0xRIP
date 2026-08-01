# Visual Baseline

Review at `1440×900` and `390×844` with the backend running and animations paused through browser developer tools.

## Fixture

- Default grave: `0xDEADBEEF`, Satoshi, “The genesis block remains eternal.”
- Arrival: no selected grave; terminal is the only work surface.
- Selection: click Satoshi and confirm the white wireframe/ring and camera focus.
- Burial: run `/bury`; verify all eight prompts remain usable.
- Summon: run `/summon 0xDEADBEEF`; verify channel header, streaming text, speaking state, and `/quit`.
- Dream: run `/dream 0xDEADBEEF`, then `/dreams 0xDEADBEEF`; provider output is excluded from pixel comparison.

## Acceptance

- Monochrome hierarchy, terminal access, grave selection, and lifecycle markers remain visible.
- Narrow layout does not clip the terminal input or command suggestions.
- Keyboard focus is visible; reduced-motion mode removes decorative transitions.
- Record reviewer, date, result, and accepted animation/provider differences below.

| Reviewer | Date | Result | Accepted differences |
| --- | --- | --- | --- |
| Codex / Playwright | 2026-08-01 | Pass | WebGL pixels and runtime animation are excluded; DOM state, accessibility labels, ritual transitions, and fixed viewports passed. |

Captured evidence is stored in `tests/visual/baseline/` for arrival, selection, burial, summon, speaking, dream, and quit at both required viewports. Run `bun run test:visual`; the TypeScript Playwright harness starts deterministic API and Vite fixture servers automatically.
