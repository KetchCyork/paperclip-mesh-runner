# Cross-machine memory ingestion

This document explains how to configure a remote node (e.g. the Windows laptop)
to ingest documents into the shared memory brain and report source connector health
back to HQ — using the `ingest` and `connector` capabilities.

---

## Architecture

```
Windows node                    HQ (MacBook Pro)
────────────                    ────────────────
OneDrive (synced)               Paperclip + Agent OS
o365 plugin (M365 Graph)  ───▶  /invoke → runner → ingest executor
                                                  │
                          ◀──── callback ──────────┘
                                                  │
                                         agent-memory-mesh
                                         (shared brain, port 8377)
```

The Windows node:
1. Advertises `ingest`, `connector`, `m365`, and `memory` capabilities.
2. Paperclip routes ingestion work to it when a task requests `capability: ingest`.
3. The `ingest` executor calls the memory-mesh `/index` endpoint (reachable over
   Tailscale from the Windows node) with the document text.
4. The `connector` executor reports live health of M365 auth and the OneDrive
   folder back to Paperclip as a run result.

---

## Setup

### 1. Configure the Windows node `.env`

```env
RUNNER_CAPABILITIES=m365,ingest,connector,memory
RUNNER_NODE_NAME=win-node

# Memory brain on HQ (reachable over Tailscale)
MEMORY_URL=http://mbp-hq.<tailnet>.ts.net:8377
MEMORY_API_KEY=<your-memory-api-key>

# M365 token cache — written by the o365 plugin after `npm run login`
M365_TOKEN_CACHE_PATH=C:\Users\<you>\AppData\Roaming\o365-plugin\token-cache.json

# Local OneDrive sync folder to watch
ONEDRIVE_WATCH_PATH=C:\Users\<you>\OneDrive - <company>
```

### 2. Authenticate M365 (once)

```bash
cd "o365 plugin"
npm run login
```

This writes a persistent MSAL token cache to `M365_TOKEN_CACHE_PATH`. After this,
the `connector` executor will report `m365-token: cached — auth ready`.

### 3. Verify connector health from Paperclip

Send an `ingest` task with `capability: connector` and `verbose: true` in the
context. The runner reports back:

```
- memory-mesh: OK (http://mbp-hq.<tailnet>.ts.net:8377)
- m365-token: cached — auth ready (C:\Users\...\token-cache.json)
- onedrive-folder: mounted (C:\Users\...\OneDrive - ...)
```

---

## Ingesting a document

### Via Paperclip task context

Send a task to the Windows node agent with:

```json
{
  "capability": "ingest",
  "content":   "<full text of the document>",
  "source":    "onedrive/proposals/q3-acme.docx",
  "notePath":  "40-proposals/q3-acme"
}
```

The runner indexes the content into the memory brain under the `notePath` and
reports `Indexed "onedrive/proposals/q3-acme.docx": N chunk(s) stored in memory brain.`

### Via the proposal ingestion pipeline

The `Mesh runner proposal ingestion/` package (separate repo) runs a watcher on
the OneDrive folder, extracts text, and POSTs ingest tasks to Paperclip
automatically. That pipeline uses the same `ingest` capability — the runner is
transparent to it.

---

## Routing rules in Paperclip

Configure the Windows node's Paperclip agent with:

| Setting | Value |
|---|---|
| Adapter type | HTTP adapter |
| Endpoint | `http://win-node.<tailnet>.ts.net:8378/invoke` |
| Header | `X-Runner-Key: <RUNNER_INBOUND_KEY>` |
| Capabilities | `m365, ingest, connector, memory` |

Paperclip will route tasks that declare `capability: ingest` or `capability: connector`
to this agent automatically.

---

## Memory mesh reachability

The memory brain runs on HQ (port `8377`). The Windows node reaches it over the
Tailscale private mesh — no public port is exposed. Verify connectivity:

```bash
# From Windows node PowerShell
curl http://mbp-hq.<tailnet>.ts.net:8377/health
# Expected: {"ok":true,"..."}
```

If unreachable, check Tailscale ACL tags (both machines must be tagged `agent-node`).

---

## Graph API first

All M365 work on the Windows node goes through **Microsoft Graph API** via the
`o365 plugin`. Never use browser automation for Outlook, Teams, SharePoint, or
OneDrive when Graph API is available — the `o365 plugin` covers all four.
