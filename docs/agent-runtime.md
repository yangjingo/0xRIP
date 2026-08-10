# Pi Agent Runtime

The Agent architecture is provider independent. Pi owns the bounded tool loop; runtime configuration selects a text provider and model without changing identity or memory storage.

## Configuration

```dotenv
PI_PROVIDER=minimax-cn
PI_MODEL=MiniMax-M2.7
PI_API_KEY=<provider-api-key>
```

The current product default selects `minimax-cn/MiniMax-M2.7` through Pi's native provider. Existing environments that set `ANTHROPIC_BASE_URL=https://api.minimaxi.com/anthropic` and `ANTHROPIC_API_KEY` are detected automatically; explicit `PI_*`, `MINIMAX_CN_API_KEY`, or `MINIMAX_API_KEY` values take precedence. No global CLI, provider login state, or provider-specific storage directory is used.

The runtime deliberately loads only `minimax-cn`, `minimax`, `openai`, `anthropic`, `google`, or `openrouter`; it does not register the SDK’s complete provider catalog.

## Agent turn

```text
visitor message
  -> ContextManager
  -> stable Role + bundled Skill + profile + episodic memory + evolving memory
  -> Pi Agent loop
  -> evolve_memory tool when stable understanding changes
  -> native message_update/text_delta events
  -> SSE terminal stream + final exchange persistence
```

The loop permits at most five tool turns and 4096 output tokens. Previous assistant messages use metadata from the configured Pi model rather than a hard-coded provider. Streaming is sourced directly from Pi's assistant-message deltas; the HTTP route does not split a completed response into simulated character chunks.

## Bounded Agent exchange

The terminal can compose existing single-identity Pi turns without creating another runtime:

```text
click primary Agent
  -> /talk or /collab @peer subject
  -> primary session: opening / proposal
  -> peer session: response / independent contribution
  -> primary session: reflection / joint synthesis
```

Every turn uses the existing `/api/summon/:id/chat/stream` contract, the selected identity's Role Skill, and that identity's own memory. The peer receives only the bounded transcript required for the next turn. The exchange is limited to three Agent responses, is cancelled by the same `AbortController` and `Ctrl+C` path as ordinary chat, and never runs as a background loop.

## Memory ownership

Providers perform inference only. On `demo/free-postgres`, versioned semantic memory lives in PostgreSQL `agent_memories`; session exchanges still live under `RIP_DATA_DIR` and are therefore ephemeral on Render Free. Changing `PI_PROVIDER` or `PI_MODEL` must not migrate or erase identity data.

Tests inject Pi’s faux provider and never require a live API key. Provider errors are redacted at HTTP/SSE boundaries, and failed responses are not persisted as successful exchanges.
