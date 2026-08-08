# 0xRIP

Files preserve evidence. 0xRIP creates a place to return to: bury memories, summon data souls, and revisit what remains through a monochrome 3D terminal.

> Experimental project. A “soul” is an AI-generated persona built from the memories and profile supplied to it; it is not the represented person.
>
> Runtime state is persisted locally, but inference is not local: conversation context and media prompts are sent to MiniMax for processing.

## Run Locally

Prerequisites: [Bun](https://bun.sh) and the MiniMax `mmx` CLI.

```bash
bun install
npm install -g mmx-cli
mmx auth login --api-key <key>
```

Copy `.env.example` to `.env` and set the text-agent credential:

```dotenv
MINIMAX_CN_API_KEY=<minimax-api-key>
```

Start the API and web client in separate terminals:

```bash
bun run dev   # Bun API: http://localhost:8000
bun run web   # Vite UI: http://localhost:5173
```

The server creates `.rip/` automatically. `ANTHROPIC_API_KEY` remains a compatibility fallback for existing local environments.

Before submitting changes, run `bun run check` for client/server/test types, Bun tests, and the production build. For visible changes, run `bun run test:visual`; its TypeScript Playwright harness verifies seven ritual states at desktop and mobile sizes.

## Production Deployment

The frontend is hosted on Vercel. The Bun API is defined by `render.yaml` as a Render Starter service in Singapore with a 1 GB persistent disk mounted at `/var/data`. SQLite, memory files, MMX credentials, and generated media all use that mount.

Render requires `MINIMAX_CN_API_KEY` as a secret. The production launcher authenticates both the Pi SDK and the pinned `mmx-cli` boundary before serving traffic. Render checks `GET /health`; locally, `bun run test:persistence` proves a created grave survives an API process restart.

After the backend is live, set Vercel's `VITE_API_URL` to its HTTPS `.onrender.com` origin and redeploy the frontend.

## Core Experience

The interface is one WebGL canvas: a Three.js graveyard and a CanvasTexture terminal share the same render surface, with no visible HTML UI. Type `/` to discover commands.

| Command | Action |
| --- | --- |
| `/bury` | Create a grave from identity, media, and persona choices |
| `/summon <id>` | Open a streaming conversation with a grave |
| `/dream <id>` | Generate a video dream from stored memories |
| `/dreams <id>` | List dream status and result URLs |
| `/list` | List graves and generated-media markers |
| `/help`, `/clear` | Discover commands or clear terminal output |
| `/quit` | Close the current summon channel and return to command mode |

## Why It Stands Out

- **A place, not a profile:** identity, memory, media, and presence gather around one grave.
- **A ritual, not a dashboard:** camera, terminal, streaming, sound, and silence form one deliberate encounter.
- **Multimodal memory, not a demo reel:** photos become remembered descriptions, epitaphs become memorial media, and accumulated traces become dreams.
- **Honest continuity:** the project remembers across visits without claiming that a generated persona is the original person.

## Architecture

The browser talks to a Bun API through typed JSON, multipart, and SSE transport. The API owns the SQLite database, Markdown/media files, the Pi-powered MiniMax text agent, and five `mmx-cli` media adapters. See [Current Architecture](docs/architecture.md) for module boundaries, core flows, persistence ownership, deployment, and verification evidence. Production risks and incomplete behavior are tracked in [Known Implementation Limitations](docs/known-limitations.md).

## Documentation

Start with the [documentation index](docs/README.md). Product intent lives in [Product Story](docs/story/story.md), implementation in [Current Architecture](docs/architecture.md), defects in [Known Implementation Limitations](docs/known-limitations.md), migration history in the [Refactor Record](docs/refactor.md), visual rules in [UI Design](docs/ui/DESIGN.md), delivery status in the [Roadmap](docs/roadmap.md), and provider details in [MiniMax Integration](docs/api/minimax.md).

Licensed under Apache-2.0.
