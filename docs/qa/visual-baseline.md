# Visual Baseline

Review at `1440×900` and `390×844` using the deterministic fixture servers started by `bun run test:visual`.

## Fixture

- Fixture: all 12 bundled Role identities, including `0xDEADBEEF` Satoshi/Immortal.
- Arrival: no selected grave and no open dialog; impossible architecture and the roaming Role population occupy the frame above a single bottom shortcut.
- Camera: drag to rotate away from the canonical view, wheel/pinch to magnify local geometry, then use `R` or `RESET VIEW` to recover the 45-degree `ALIGN` view. Opening a terminal must freeze the camera.
- Commands: typing `/` opens a system console with shell prompt, square rules, scanlines, typed prefixes, suggestions, and a block cursor; it does not start an Agent conversation.
- Collaboration: after clicking a primary Agent, `/collab @boss <task>` renders attributable primary, peer, and synthesis turns in the same terminal and remains cancellable with `Ctrl+C`.
- Selection: click Satoshi’s Agent and confirm that its stone/signal state and bottom channel open together; subsequent terminal pointer and wheel input must not move the camera.
- Burial: run `/bury`; verify all eight prompts remain usable.
- Conversation: click the Agent, then verify the bottom channel header, streaming text, speaking state, and `/quit`.
- Legacy dream state: run `/dream 0xDEADBEEF`, then `/dreams 0xDEADBEEF`; this checks temporary command compatibility only, not a configured provider.

## Acceptance

- Stone/void/rust hierarchy, console access, Agent selection, and lifecycle markers remain visible.
- Narrow layout does not clip terminal input, command suggestions, or ritual markers.
- Canonical TTY interaction remains complete: line insertion at the cursor, Home/End, character and word movement, history/search, kill/yank, interrupt/EOF, completion, paste, and paging. Reduced-motion mode removes decorative world transitions but preserves legible one-shot key feedback.
- Exactly one visible canvas is present and all terminal pixels are rendered by WebGL.
- Only an Agent pointer action opens conversation. Arrival has no terminal panel; slash input may reveal the separate system console but cannot link an Agent.
- Camera azimuth and zoom change under world gestures, authored headings report `ALIGN`, reset returns to 45 degrees at `1.0X`, and terminal-open gestures leave that state unchanged.
- Record reviewer, date, result, and accepted animation/provider differences below.

## TTY performance baseline

At `1440×900`, a headless Chromium instrumentation run typed the 38-character string `/collab @boss benchmark terminal input` with a 12 ms key delay. Before frame coalescing it observed 79 Canvas clears and 78 WebGL texture uploads during the burst; after optimization it observed 3 clears and 2 uploads. This is a relative render-work baseline for the same machine, not a device-independent FPS claim. The visible terminal still preserves every character, cursor position, suggestion, and mechanical key response. Stream batching and scrollback bounds are covered by `tests/unit/terminal-performance.test.ts`.

| Reviewer | Date | Result | Accepted differences |
| --- | --- | --- | --- |
| Codex / Playwright | 2026-08-10 | Pass | Slash discovery, bounded primary/peer/synthesis streaming, controlled camera rotation/zoom/reset/lock, LARGE/FULL terminal modes, and both required viewports passed. |
| Codex / Playwright | 2026-08-09 | Pass | Impossible monument, Agent pointer selection, contextual Enter, Canvas pixels, command flow, ritual transitions, and fixed viewports passed; individual screen-reader semantics remain a known limitation. |

Captured evidence is stored in `tests/visual/baseline/` for arrival, camera rotation/zoom, commands, selection, terminal sizing, collaboration, photo memory, burial, speaking, dream, and quit at both required viewports. Run `bun run test:visual`; the TypeScript Playwright harness starts deterministic API and Vite fixture servers automatically.
