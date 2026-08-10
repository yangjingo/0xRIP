# Product Story

0xRIP is a persistent 3D world for meeting Agents that change through remembered experience. Its central promise is not “chat inside a scene.” Space gives an Agent a place in the world; evolving memory gives it continuity through time.

## The two systems

### The world

The visitor enters one WebGL surface rather than a dashboard. Architecture, paths, regions, objects, and moving NPCs are the interaction model. The current impossible memorial is the first authored region and the technical foundation for a larger open world. Its orthographic camera can rotate and zoom within authored limits: selected isometric headings align separated bridges and stairs in screen space, while moving away from them reveals the underlying 3D offset.

An Agent’s position and presence must eventually matter: where it lives, what it can perceive, whom it encounters, and how world events alter context. UI overlays should not replace spatial interaction.

### The Agent

There is one Pi Agent architecture, instantiated with a selected identity context. Model providers are replaceable inference engines; they do not own identity. The Agent persists continuity through:

- a profile that anchors identity;
- recent conversation for working context;
- episodic memories promoted from sessions;
- versioned semantic memories that can be revised as understanding changes.

The Agent should evolve by correcting and consolidating what it knows, not by endlessly appending transcripts. A memory is traceable data, not a claim of consciousness.

## Current encounter

1. Enter the 3D memorial.
2. Rotate the memorial, zoom into a local detail, or settle on an `ALIGN` view to read an impossible path.
3. Discover one of the bundled Role identities or create another durable identity.
4. Select its roaming NPC in the world.
5. Open a channel and converse through the Pi Agent.
6. Invite a second world identity for a bounded dialogue or a concrete collaboration task.
7. Let stable facts, preferences, goals, and relationship changes revise each identity's semantic memory.
8. Leave and return later to contexts that remember.

The current command surface supports discovery and world management through `/agents`, `/bury`, `/list`, `/help`, `/clear`, and `/quit`. Conversation opens only by clicking a primary Agent in the world. From that active spatial link, `/talk @agent <topic>` runs a bounded Agent-to-Agent dialogue and `/collab @agent <task>` runs proposal, peer contribution, and primary synthesis. These are explicit visitor actions, not claims of independent consciousness or background autonomy.

## Role Skills initialize the first inhabitants

The 12 `src/role/*/SKILL.md` files are bundled behavioral contexts. Each one is materialized as a stable default NPC and injected into the shared Pi Agent runtime after that NPC is clicked. A Role that describes persona distillation begins as an onboarding Agent and evolves as the visitor supplies evidence.

The Skill initializes behavior but does not own identity. Stable IDs, profiles, sessions, and evolving memory remain local data, so changing a Skill or MiniMax model does not silently replace an Agent's history.

## Product boundaries

- Never claim that an Agent is the original person represented by supplied data.
- Keep durable memory inspectable, versioned, and provider independent.
- Do not equate more model calls or generated media with evolution.
- Prefer world actions and spatial consequences over additional dashboard panels.
- Keep multi-Agent exchanges bounded, cancellable, attributable, and initiated from a spatially linked identity.
- Keep the 3D system and Agent system independently testable, joined by stable identity IDs and events.

## Success

The product succeeds when returning visitors notice both kinds of continuity: the world has become a place they understand, and the Agent remembers enough to have genuinely changed. Visual spectacle without memory is a scene demo; memory without a world is another chatbot.
