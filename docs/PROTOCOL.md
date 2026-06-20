# Protocol: how the runner talks to Paperclip

This runner implements Paperclip's **HTTP adapter** ("fire-and-forget") model,
which is how Paperclip coordinates an agent running on a different machine. All
endpoint/payload shapes here follow Paperclip's published HTTP-adapter and REST
docs; if Paperclip changes them, `src/paperclip-client.ts` and `src/server.ts`
are the only files to adjust.

Sources:
- Paperclip HTTP adapter docs (invoke + callback): https://paperclip.ing/docs
- REST API overview/auth: base `http://localhost:3100/api`, Bearer agent keys,
  `X-Paperclip-Run-Id` on mutations, company-scoped paths.

## The loop

```
Paperclip (HQ)                         Mesh runner (this machine)
─────────────                          ──────────────────────────
heartbeat fires ──POST /invoke────────▶ accept, return 202 immediately
{ runId, agentId, context }            run the matching executor locally
                                       │
   run marked succeeded/failed ◀──POST─┘ /api/heartbeat-runs/{runId}/callback
   usage + cost recorded               { status, result, usage, costUsd, ... }
```

## Inbound: the wake

Paperclip POSTs to this runner's `/invoke`:

```json
{ "runId": "run_123", "agentId": "agent_abc", "context": { "taskTitle": "...", "taskBody": "...", "command": "..." } }
```

The runner replies `202 { "status": "accepted", "runId": "run_123" }` right away,
then does the work asynchronously. Protect this endpoint with `RUNNER_INBOUND_KEY`
(sent by Paperclip as the `X-Runner-Key` header — configured in the agent's adapter
headers).

## Outbound: the callback

When the work finishes, the runner reports to Paperclip:

```
POST {PAPERCLIP_API_URL}/heartbeat-runs/{runId}/callback
Authorization: Bearer {PAPERCLIP_API_KEY}
X-Paperclip-Run-Id: {runId}
Content-Type: application/json

{ "status": "succeeded", "result": "...", "usage": { "inputTokens": 0, "outputTokens": 0 }, "costUsd": 0, "model": "...", "provider": "..." }
```

On failure it sends `{ "status": "failed", "errorMessage": "..." }`.

## Auth + the honest caveat

Three Paperclip auth methods exist: long-lived **agent API keys**, per-heartbeat
**run JWTs**, and UI **session cookies**. This runner uses an agent API key.

Important limitation, confirmed by a self-hosted user on Paperclip's tracker:
**agent-key auth is scoped to agent-level actions** (report your own runs, comment,
update your own work). **Board-level mutations** (creating/assigning issues for
other agents, etc.) currently still expect an interactive board session, so the
runner deliberately does not attempt them. If Paperclip ships a scoped
"board-automation" token, we can extend `paperclip-client.ts` to use it.

## Configuring the agent in Paperclip

Create an agent whose adapter type is the HTTP adapter, pointed at this runner:

- endpoint: `http://<this-node>.<tailnet>.ts.net:8378/invoke`
- method: `POST`
- headers: `X-Runner-Key: <RUNNER_INBOUND_KEY>`
- payload template: include `runId`, `agentId`, and the task context fields

Give the agent the capabilities this node advertises (see `docs/CAPABILITIES.md`)
so Paperclip routes the right work to the right machine.
