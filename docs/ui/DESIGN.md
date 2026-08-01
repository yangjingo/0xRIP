# 0xRIP UI Design

0xRIP is a live ritual staged in a 3D memorial world. The terminal is the only work surface; the graveyard supplies place and atmosphere. Every visual decision should reinforce the current ritual state rather than expose more controls.

## Design Principles

1. **One surface:** commands, guidance, output, and errors stay inside the terminal.
2. **One focus:** the selected grave and current action dominate; metadata recedes.
3. **Severe restraint:** monochrome, sharp edges, thin rules, and minimal motion.
4. **Authored language:** copy sounds ceremonial and direct, never like SaaS chrome.

Do not introduce dashboards, cards, floating utilities, light mode, rounded corners, glass, blur, or decorative shadows.

## Visual Hierarchy

Priority is fixed:

1. Current state — selecting, burying, summoning, dreaming, or closing.
2. Ghost presence — streamed reply, speaking state, and grave identity.
3. Command legibility — prompt, slash verbs, and concise feedback.
4. Atmosphere — monoliths, grid, fog, particles, and ambient sound.

The world must remain lower contrast and less active than the terminal.

## Regions

- **World:** full-canvas black environment with restrained fog, grid, platform, grave geometry, and ghost mass.
- **Terminal:** a single rectangular shell available in the empty graveyard and visually attached to grave context after selection; output and input remain visibly separated.
- **Command palette:** appears only after `/`, stays within terminal flow, and disappears after selection or dismissal.
- **Presence cues:** cursor, spinner, waveform, audio, and focus transitions appear only while their state is active.

## Color

Color communicates role, not decoration.

| Role | Value | Use |
| --- | --- | --- |
| Canvas | `#000000` | Page, fog, negative space |
| Raised dark | `#050505`–`#1a1a1a` | Input, active suggestion, monument surfaces |
| Primary | `#ffffff` | Active controls, live reply, selected wireframe |
| Body | `#dddddd` | Readable terminal output |
| Muted | `#888888` | System text and secondary context |
| Faint | `#555555` | Hints and inactive structure |
| Border | `#222222`–`#333333` | Dividers and frames |
| Error | `#ff4444` | Failure, offline state, or blocked action only |

Do not add green success, blue information, or yellow warning states. Use wording and contrast instead.

## Typography & Shape

Use `JetBrains Mono`, falling back to `Courier New`, `Consolas`, then `monospace`. Body text is `13–14px`; suggestions are `12px`; labels and hints are `10px`; the wordmark is `28px/700`. Reserve italics for ghost speech and uppercase for short system labels.

All surfaces have square corners. Depth comes from the 3D scene, small surface-value changes, selection wireframes, and focus motion—not CSS elevation effects.

## Terminal Metrics

- Target width: about `600px` in the 3D `Html` layer.
- Scrollable output: about `280px`; input: about `48px`.
- Shell padding: about `24px`; output vertical padding: about `16px`.
- On narrow viewports, preserve readable type and input access before preserving the 3D composition.

## Interaction & Motion

- `/` opens suggestions; arrow keys move; `Tab` completes; `Enter` selects; `Escape` dismisses.
- Clicking a grave selects it, moves the camera, and reveals its terminal context.
- Replies stream progressively; speech and ambient audio may accompany an open channel.
- `/quit` returns to command mode and stops summon ambience and requiem playback; grave selection remains.

Allow only motion that explains state: camera focus, streaming cursor, subtle waveform, slow fog or particle drift. Avoid bounce, playful easing, decorative parallax, busy hover effects, and game-like idle animation.

## Review Checklist

- Is there exactly one dominant interaction surface?
- Is the active grave or ritual obvious without extra explanation?
- Does every animation communicate a state change?
- Is all non-error color within the black-to-white scale?
- Can keyboard users discover, navigate, and dismiss the command palette?
- Does the scene still recede behind the terminal?
