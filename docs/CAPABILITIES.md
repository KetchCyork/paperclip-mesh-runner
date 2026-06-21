# Capabilities (executors)

A **capability** is something this machine can do. Each is an *executor*: one file
that default-exports an `Executor`. The runner picks an executor per task and only
offers the ones listed in `RUNNER_CAPABILITIES`.

## Built-in

| Capability | What it does |
| --- | --- |
| `shell` | Runs a shell command locally and returns its output. |
| `memory` | Queries the shared memory mesh (agent-memory-mesh) over the tailnet. |
| `local-model` | Answers via a local model served by Ollama (private, free). |
| `ingest` | Indexes a document into the memory brain via the memory-mesh `/index` endpoint. Expects `content`, `source`, and optional `notePath` in task context. |
| `connector` | Reports health of configured source connectors: memory mesh reachability, M365 token cache status, and OneDrive folder mount. |

## Map capabilities to machines

Set `RUNNER_CAPABILITIES` per node so Paperclip routes work to the right hardware:

| Machine | Suggested capabilities |
| --- | --- |
| MacBook Pro 2026 (HQ) | `local-model,memory` (heavy private inference + the brain) |
| MacBook Pro 2017 (Linux) | `shell,memory,render` (headless jobs, renders) |
| Windows laptop (work) | `m365,ingest,connector,memory` (M365 Graph, document ingestion, connector health) |

(`render`, `m365`, and `motion` are executors to be added next — see below.)

## Add a new capability

1. Create `src/executors/<name>.ts` that default-exports an `Executor`:

```ts
import type { Executor } from "./types.js";

const mine: Executor = {
  capability: "render",
  description: "Render a Remotion video from a spec.",
  async run(task, ctx) {
    // ...do the work on this machine...
    return { output: "rendered /path/to/video.mp4" };
  },
};
export default mine;
```

2. Register it in `src/executors/registry.ts` (add to the `BUILTIN` array).
3. Add the capability name to this node's `RUNNER_CAPABILITIES`.

That's it — the node now advertises and can run the new capability. Side-effectful
executors (anything that sends/posts/deletes) should require explicit operator
configuration and keep this node's agent key narrowly scoped.

## Connector and ingestion capabilities

The `ingest` and `connector` capabilities are designed for the Windows node in
the three-machine architecture. See
[`docs/MEMORY-INGESTION.md`](MEMORY-INGESTION.md) for full setup instructions.

**Required env vars for `ingest`:**
- `MEMORY_URL` — memory brain endpoint (reachable over Tailscale)
- `MEMORY_API_KEY` — API key for the memory mesh

**Required env vars for `connector`:**
- `MEMORY_URL` — as above
- `M365_TOKEN_CACHE_PATH` — path to MSAL token cache from the o365 plugin
- `ONEDRIVE_WATCH_PATH` — local OneDrive sync folder path

Both capabilities extend the `ExecutorContext` with `m365TokenCachePath` and
`oneDriveWatchPath` fields, populated from the env vars above.
