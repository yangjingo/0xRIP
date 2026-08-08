# Visual Baseline

Review at `1440×900` and `390×844` using the deterministic fixture servers started by `bun run test:visual`.

## Fixture

- Default grave: `0xDEADBEEF`, Satoshi, “The genesis block remains eternal.”
- Arrival: no selected grave; terminal is the only work surface.
- Selection: summon Satoshi and confirm grave identity, camera focus, and an uncropped HUD.
- Burial: run `/bury`; verify all eight prompts remain usable.
- Summon: run `/summon 0xDEADBEEF`; verify channel header, streaming text, speaking state, and `/quit`.
- Dream: run `/dream 0xDEADBEEF`, then `/dreams 0xDEADBEEF`; provider output is excluded from pixel comparison.

## Acceptance

- Monochrome hierarchy, terminal access, grave selection, and lifecycle markers remain visible.
- Narrow layout does not clip terminal input, command suggestions, or ritual markers.
- Keyboard interaction remains complete; reduced-motion mode removes decorative transitions.
- Exactly one visible canvas is present and all terminal pixels are rendered by WebGL.
- Record reviewer, date, result, and accepted animation/provider differences below.

| Reviewer | Date | Result | Accepted differences |
| --- | --- | --- | --- |
| Codex / Playwright | 2026-08-08 | Pass | Canvas pixels, WebGL debug state, command flow, ritual transitions, and fixed viewports passed; individual screen-reader semantics remain LIM-14. |

Captured evidence is stored in `tests/visual/baseline/` for arrival, selection, burial, summon, speaking, dream, and quit at both required viewports. Run `bun run test:visual`; the TypeScript Playwright harness starts deterministic API and Vite fixture servers automatically.
