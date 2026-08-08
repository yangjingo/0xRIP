# 0xRIP WebGL UI Design

0xRIP is a live ritual staged in a Three.js memorial world. The entire visible experience is one WebGL canvas: the graveyard supplies place and atmosphere, while a CanvasTexture terminal supplies commands, guidance, output, and state.

## Design Principles

1. **One canvas:** no visible HTML overlays, inputs, buttons, navigation, cards, or fallback panels.
2. **One surface:** commands, guidance, output, suggestions, errors, and lifecycle markers stay inside the WebGL terminal.
3. **One focus:** the selected grave and current ritual dominate; metadata recedes.
4. **Severe restraint:** monochrome, sharp edges, thin rules, scanlines, and minimal motion.
5. **Authored language:** copy sounds ceremonial and direct, never like SaaS chrome.

Do not introduce dashboards, floating utilities, light mode, rounded corners, colored status systems, blur, decorative shadows, or DOM-based visual controls.

## Rendering Model

- `app.tsx` owns exactly one React Three Fiber `Canvas`.
- The 3D pass renders fog, grid, platform, graves, ghost presence, lights, and post-processing.
- The HUD pass renders a full-viewport plane using a `THREE.CanvasTexture` produced by `terminal-texture.ts`.
- Terminal content is redrawn from feature state; it must not query DOM layout or duplicate command behavior.
- Keyboard, paste, wheel, and detached file-picker adapters may use browser APIs, but they must not create a visible parallel interface.

## Visual Hierarchy

1. Current ritual — arriving, burying, summoning, dreaming, or leaving.
2. Ghost presence — streamed reply, speaking state, and grave identity.
3. Command legibility — prompt, slash verbs, suggestions, and concise feedback.
4. Atmosphere — monoliths, grid, fog, bloom, scanlines, and ambient sound.

The world remains lower contrast and less active than the terminal texture.

## Color and Type

Use black `#000000` for the canvas, near-black values for terminal depth, white for active content, gray for body/system text, and red `#ff4444` only for failure or severed signal. Do not add green, blue, or yellow semantic colors.

Use a monospace stack headed by `JetBrains Mono`, then `Consolas`, `Courier New`, and `monospace`. Scale the texture layout from viewport width so the same hierarchy survives `1440×900` and `390×844`. All surfaces have square corners; depth comes from the scene, borders, texture contrast, and camera movement.

## Interaction and Motion

- `/` opens suggestions; arrows move; `Tab` completes; `Enter` submits; `Escape` dismisses.
- Clicking a grave selects it and moves the world camera without moving or cropping the HUD.
- Wheel and Page Up/Page Down scroll terminal history.
- Replies stream progressively; speaking, ambience, and requiem may accompany an open channel.
- `/quit` returns to command mode and stops summon audio while retaining grave selection.

Allow only motion that communicates state: camera focus, streaming cursor, restrained waveform, slow fog, or particles. Avoid bounce, playful easing, decorative parallax, and game-like idle animation.

## Review Checklist

- Is there exactly one canvas and no visible DOM overlay?
- Is the active grave or ritual obvious without extra controls?
- Are the prompt and latest output readable at desktop and narrow sizes?
- Can the full command palette be operated from the keyboard?
- Does camera movement leave the HUD fixed and uncropped?
- Does every animation communicate a state change?
- Is all non-error color within the black-to-white scale?
