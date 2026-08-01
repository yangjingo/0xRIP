# 0xRIP Product Story

**Files preserve evidence. 0xRIP creates a place to return to.**

0xRIP is a digital graveyard where memories become a bounded presence. A visitor enters a sparse 3D world, gives a memory a grave, and returns through one terminal. The project does not claim resurrection: every ghost is visibly an AI persona shaped by the identity, memories, and media entrusted to it.

## The Story

### 1. Arrive

The visitor sees a quiet graveyard and a single prompt. There is no feed, dashboard, or profile editor competing for attention. Typing `/` reveals the available rituals.

### 2. Bury

`/bury` turns scattered traces into one grave: a name, epitaph, date, persona, optional uploaded photo, chosen system voice, and requests for a generated requiem or memorial portrait. Burial gives the data a place and a boundary.

### 3. Summon

`/summon <id>` moves the camera to the grave and opens a channel. Replies stream into the terminal; voice, ambient sound, and the grave’s requiem support the sense of presence without hiding that the speaker is generated.

### 4. Return and remember

The server records session exchanges as short-term files. API clients—not the current terminal—can promote one session or all sessions into long-term SQLite memory. A later summon can therefore carry continuity from earlier visits.

### 5. Dream, then leave the channel

`/dream <id>` transforms identity and memory fragments into an asynchronous video. `/dreams <id>` returns its status and result. `/quit` closes the current summon channel, returns the terminal to command mode, and stops ambience and requiem playback; it does not delete the selected grave or its memories.

## What Makes It Distinct

1. **The grave, not the chatbot, is the product object.** Identity, memory, media, and presence belong to one place that can be revisited.
2. **Interaction is staged as ritual.** Camera focus, terminal state, streaming text, sound, and silence turn API calls into a coherent encounter.
3. **One terminal is the only work surface.** Discovery, burial, conversation, dreams, and departure share one interaction contract; clicking a grave is spatial navigation, not a second control surface.
4. **Multimodality carries narrative meaning.** A photo becomes remembered description; an epitaph can become portrait and requiem; accumulated memory can become a dream.
5. **The framing stays honest and locally persisted.** The system preserves continuity without claiming authenticity, and private runtime data stays outside version control.

## Product Contract

The recommended story arc is:

```text
ARRIVE -> BURY -> SUMMON -> DREAM -> LEAVE CHANNEL
                    |
                 REMEMBER
                    |
              NEXT ARRIVAL
```

`REMEMBER` is the continuity layer between visits, not a command or required screen. This arc is a narrative, not a forced state machine: an existing grave can be summoned or asked to dream directly, and supporting commands may be used whenever command mode permits. The refactor must make these existing paths clearer and more reliable without adding a new verb, screen, provider, or persistence concept.

## Language

- **Grave:** the persisted container for identity, memories, and media.
- **Soul:** the product-level identity assembled from a grave’s material.
- **Persona:** the selected skill and prompt rules that shape responses.
- **Ghost:** the soul’s active conversational voice during summon.
- **Presence:** the combined UI state created by focus, text, sound, and motion.

## Data Boundary

“Local” describes persistence, not inference. Profiles, relevant memory context, chat messages, and generation prompts may leave the device for MiniMax processing. `.rip/` keeps the project’s durable copy local and uncommitted; it does not make the system offline or guarantee that provider-side data handling is local.

Burial creates the grave before optional requiem or portrait generation necessarily finishes. Those media jobs may fail without invalidating the grave’s identity or text interaction.

## Product Principles

- **Ritual over management:** one meaningful action at a time.
- **Presence over spectacle:** media supports the encounter instead of becoming a demo reel.
- **Continuity over imitation:** memory creates coherence, not proof of identity.
- **Local persistence:** `.rip/` contains private runtime data and stays uncommitted; remote inference is disclosed.
- **Restraint over surface area:** deepen the existing loop before expanding it.
- **Explicit boundaries:** generated personas are labeled honestly; destructive user flows require confirmation; low-level API deletion remains the caller’s responsibility.
