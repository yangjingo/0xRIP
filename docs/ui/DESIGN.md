# 0xRIP — The Impossible Memorial

0xRIP is the first authored region of a Three.js/WebGL world. Its current visual identity is an original orthographic impossible monument: paths seem to connect across depth at authored viewpoints, data souls patrol silent platforms, and a restrained ritual console links the player to their evolving Agents.

The direction uses high-level spatial-puzzle traits—orthographic projection, geometric architecture, negative space, and perceptual alignment—without copying another game's characters, levels, symbols, or assets.

## TASTE Standard

- **Intent:** every object must support approach, selection, remembrance, or departure.
- **Restraint:** stone, shadow, signal; remove an effect before adding another.
- **Consistency:** architecture, graves, NPCs, ghost state, and HUD use the same geometry and palette grammar.
- **Narrative:** the player crosses a memorial; they do not operate a dashboard.

The memorable image is a small signal-bearing Agent walking across a large, seemingly impossible stone structure. A compact hardware-terminal channel appears only when the player makes contact.

## Visual System

### Projection and composition

- The world uses one controlled orthographic/isometric camera. Drag rotates, wheel/two-finger pinch zooms toward a detail, and four authored headings snap into `ALIGN`; selection itself must not rotate or reframe the view.
- Keep polar angle and zoom bounded. The viewer may inspect construction and reveal real depth offsets, but must not flip underneath the monument or lose it in an unconstrained orbit.
- Architecture owns most of the frame. No terminal panel is open on arrival: only one unobtrusive shortcut line sits at the bottom. The full console appears after an Agent click, slash-command input, or burial flow.
- Bridges may align in screen space while remaining disconnected in 3D; stairs, portals, counterweights, and suspended masses explain traversal without literal realism.
- Large void areas are intentional. Do not fill them with particles, panels, labels, or scenery.

### Palette

| Role | Value | Use |
| --- | --- | --- |
| Void | `#08090a` | Background, portal cuts, deep shadow |
| Ink | `#17191a` | Dormant Agents, spectral geometry |
| Stone | `#c9c1b3` | Primary architecture |
| Light stone | `#e2ddd3` | Selected faces and focal planes |
| Shade | `#666b68` | Secondary monuments and depth |
| Signal | `#a84d3f` | Paths, selection rings, active rules |
| Live signal | `#d98268` | Cursor, linked Agent, speaking state |

No additional semantic colors. The rust signal is information, not decoration.

### Typography

Use `Palatino Linotype`/Palatino/Georgia for the memorial wordmark and a narrow monospace stack for console text. The serif identity should feel archival; the mono layer should feel operational. Avoid generic sans-serif product typography.

## Architecture Grammar

- Use unrounded boxes, four-sided columns, octahedra, hard stairs, and exact planar cuts.
- Materials are matte and slightly rough. Gloss, glass, chrome, neon bloom, and ornamental detail are forbidden.
- One warm key light reveals planes; a weak rust rim light marks signal-bearing edges.
- Shadows must be readable enough to explain height but soft enough to preserve ambiguity.
- Impossible alignments are authored at four isometric azimuths. Bridges and stairs may be physically separated but visually connect in `ALIGN`; rotating into `FREE` must make the offset legible.

## Agent NPC Loop

Each bundled Role and each user-created durable Grave owns one scene Agent. The first run contains all 12 Role NPCs.

1. **Patrol:** a deterministic local route keeps the memorial alive without provider cost.
2. **Focus:** pointer selection turns the figure to light stone, reveals its signal ring, and updates the Agent readout.
3. **Link:** clicking the Agent opens its bottom channel. Grave markers and slash commands must not bypass this spatial action or open the primary Agent conversation.
4. **Converse/collaborate:** the server-side Pi Agent supplies identity context, streaming, and versioned memory evolution. Only after the primary spatial link may `/talk` or `/collab` invite one named peer into a bounded exchange.
5. **Remember/leave:** signal geometry and lifecycle markers communicate memory continuity without adding panels.

NPC motion is presentation state; intelligence begins at the summon boundary. Never imply that local idle animation is autonomous thought.

## HUD Rules

- All visible UI remains inside the WebGL CanvasTexture.
- The HUD plane must not intercept scene raycasts.
- The top identity and bottom ritual arc stay fixed; world-camera changes must never crop them.
- The HUD exposes `VIEW`, `ZOOM`, and `ALIGN/FREE`, plus a square `RESET VIEW` target. `R` invokes the same reset while no terminal channel is open.
- Opening any terminal panel locks the world camera. Pointer and wheel input then belongs to TTY interaction and output scrolling.
- Arrival shows no dialog panel. Clicking an Agent opens the full channel; `/quit` closes and hides it.
- The open channel uses square double rules, an opaque ink surface, scanlines, shell-style prompts, typed prefixes, and a block cursor. It should read as an operational terminal rather than a translucent card.
- Input follows canonical TTY/readline habits, including cursor/word movement, history and reverse search, kill/yank, interrupt, EOF, completion, paste, and output paging. The cursor must render at the true edit position.
- Every accepted stroke gets one restrained physical response: a synthesized switch transient, sub-2-pixel WebGL recoil, brief rust signal flash, and optional short vibration. Key repeat may repeat the response; decorative idle movement must not imitate typing.
- Keep the response on the GPU hot path: key feedback must not force per-frame CanvasTexture uploads. Coalesce texture work to one paint per browser frame, cap streamed text presentation near 30 FPS, and stop terminal-only animation paints while the panel is hidden.
- Terminal history remains legible but visually subordinate to the monument.
- The Agent readout names the selected soul and explains the click-to-talk interaction.
- On portrait screens, preserve an unobstructed upper world field before allocating console height.

## Motion

Allow slow NPC patrol, subtle body float, linked-signal rotation, streamed text, restrained ghost motion, and direct user-controlled camera motion. `prefers-reduced-motion` switches the canvas to demand rendering and freezes decorative movement without disabling explicit rotate/zoom gestures. Avoid camera shake, bounce, confetti, fast automatic orbit, idle particle storms, and continuous decorative transitions.

## Acceptance Checklist

- Does the first frame read as a spatial memorial rather than a terminal background?
- Is at least one Agent visibly present and clickable before any command is typed?
- Is the arrival frame free of an open terminal dialog?
- Does clicking an Agent open the bottom channel without a DOM control or slash-command bypass?
- Do readline shortcuts behave consistently on both command and Agent channels?
- Does key feedback feel mechanical without moving the locked world camera or obscuring typed text?
- Does a returning Agent visibly remain the same world identity while its server memory can evolve?
- Do all four authored headings settle into `ALIGN`, while `FREE` angles reveal the bridge and stair depth offsets?
- Can desktop and touch users rotate, inspect a local detail, reset the view, and open a terminal without gesture conflict?
- Does a rapid input burst remain cursor-correct while producing at most one texture paint per browser frame, with no event-listener churn or unbounded scrollback growth?
- Are stone, void, and rust signal the only color families?
- Does the console remain readable at `1440×900` and `390×844` without swallowing the world?
- Are every Grave/NPC state and all public ritual commands still backed by the existing API and persistence contracts?
