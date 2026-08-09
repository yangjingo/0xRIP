# Visual Baseline

Review at `1440×900` and `390×844` using the deterministic fixture servers started by `bun run test:visual`.

## Fixture

- Fixture: all 12 bundled Role identities, including `0xDEADBEEF` Satoshi/Immortal.
- Arrival: no selected grave and no open dialog; impossible architecture and the roaming Role population occupy the frame above a single bottom shortcut.
- Commands: typing `/` opens a system console with shell prompt, square rules, scanlines, typed prefixes, suggestions, and a block cursor; it does not start an Agent conversation.
- Selection: click Satoshi’s Agent and confirm that its stone/signal state and bottom channel open together without moving the fixed camera.
- Burial: run `/bury`; verify all eight prompts remain usable.
- Conversation: click the Agent, then verify the bottom channel header, streaming text, speaking state, and `/quit`.
- Legacy dream state: run `/dream 0xDEADBEEF`, then `/dreams 0xDEADBEEF`; this checks temporary command compatibility only, not a configured provider.

## Acceptance

- Stone/void/rust hierarchy, console access, Agent selection, and lifecycle markers remain visible.
- Narrow layout does not clip terminal input, command suggestions, or ritual markers.
- Canonical TTY interaction remains complete: line insertion at the cursor, Home/End, character and word movement, history/search, kill/yank, interrupt/EOF, completion, paste, and paging. Reduced-motion mode removes decorative world transitions but preserves legible one-shot key feedback.
- Exactly one visible canvas is present and all terminal pixels are rendered by WebGL.
- Only an Agent pointer action opens conversation. Arrival has no terminal panel; slash input may reveal the separate system console but cannot link an Agent.
- Record reviewer, date, result, and accepted animation/provider differences below.

| Reviewer | Date | Result | Accepted differences |
| --- | --- | --- | --- |
| Codex / Playwright | 2026-08-09 | Pass | Impossible monument, Agent pointer selection, contextual Enter, Canvas pixels, command flow, ritual transitions, and fixed viewports passed; individual screen-reader semantics remain a known limitation. |

Captured evidence is stored in `tests/visual/baseline/` for arrival, commands, selection, burial, speaking, dream, and quit at both required viewports. Run `bun run test:visual`; the TypeScript Playwright harness starts deterministic API and Vite fixture servers automatically.
