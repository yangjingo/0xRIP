# MiniMax Integration

0xRIP uses MiniMax through two boundaries:

| Boundary | Use | Implementation |
| --- | --- | --- |
| Pi SDK over MiniMax’s Anthropic-compatible API | Ghost conversation, tool-call decisions, and bounded loop control with `MiniMax-M2.7` | `src/server/agent/loop.ts` |
| `mmx` CLI subprocess | Speech, image, music, video, and vision | `src/server/services/mmx.ts` and `src/server/agent/tools/` |

Keep provider-specific parsing and failure handling behind these boundaries. Product services and UI components should consume stable project responses.

MiniMax processing is remote. Conversation requests may include persona instructions, profile data, relevant memories, and chat messages; media commands send prompts or referenced inputs through the provider. Local `.rip/` persistence does not make inference local.

## Setup

```bash
npm install -g mmx-cli
mmx auth login --api-key <key>
mmx auth status
```

The Bun process also needs:

```dotenv
MINIMAX_CN_API_KEY=<minimax-api-key>
```

Never commit `.env`, `.rip/`, or generated media.

## Text Flow

```text
terminal
  -> POST /api/summon/:id/chat
     or POST /api/summon/:id/chat/stream
  -> GhostAgent + ContextManager
  -> @earendil-works/pi-agent-core Agent Loop
  -> @earendil-works/pi-ai minimax-cn provider
  -> MiniMax-M2.7 (max 4096 tokens, at most 5 tool iterations)
  -> JSON or SSE response
```

The context includes the persona skill, profile, selected memories, and a sliding conversation window. Pi owns provider streaming, tool validation/execution, and error events. `MINIMAX_CN_API_KEY` is primary; `ANTHROPIC_API_KEY` remains a compatibility fallback for existing local environments.

## Media Contracts

| Capability | CLI command | Project entry points |
| --- | --- | --- |
| Speech | `mmx speech synthesize` | `/api/generate/speech`, `mmx-speech.ts` |
| Image | `mmx image generate` | `/api/generate/image`, `mmx-image.ts` |
| Music | `mmx music generate` | `/api/summon/:id/requiem`, `mmx-music.ts` |
| Video | `mmx video generate --async` | `/api/generate/video`, dream routes, `mmx-video.ts` |
| Vision | `mmx vision describe` | grave photo upload, `mmx-vision.ts` |

Video submission returns a task ID. Poll `GET /api/generate/video/:taskId` for direct generations or `GET /api/summon/:graveId/dreams/:dreamId` for dreams until it reports completion or failure; do not treat submission as a finished video.

Media output belongs under `.rip/`. Create the destination directory before invoking `mmx`, because some CLI versions fall back to the working directory when `--out` points to a missing directory.

## Adapter Rules

- Invoke `mmx` with an argument array through `Bun.spawn`; never compose a shell command from user input.
- Apply a bounded timeout. Music and other generation requests can exceed Bun’s short default idle window; the server currently allows up to 120 seconds.
- Normalize CLI JSON at the adapter. Image versions have returned `saved`, `image_urls`, nested `data.image_urls`, or a single `url`.
- Return concise errors without credentials, full prompts containing private memories, or subprocess environment data.
- Treat media generation during burial as non-blocking. A successful grave response does not prove that its requiem or portrait completed.
- Use `node:path` helpers for filesystem paths; do not assume POSIX separators on Windows.

## Diagnostics

Check the boundary from the inside out:

First create `.rip/` with `mkdir -p .rip` on POSIX shells or `New-Item -ItemType Directory -Force .rip` in PowerShell.

```bash
mmx auth status
mmx quota
mmx speech synthesize --text "signal check" --out .rip/signal.mp3
bun run dev
```

Then exercise one project endpoint:

```bash
curl -X POST http://localhost:8000/api/generate/speech \
  -H "Content-Type: application/json" \
  -d '{"text":"signal check"}'
```

Common causes of failure are a missing global `mmx` binary, expired CLI authentication, a missing `MINIMAX_CN_API_KEY`, unavailable quota, a missing output directory, or an unexpected CLI response shape. Record durable fixes in adapters or tests rather than appending dated manual test logs here.
