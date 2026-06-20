# paperclip-mesh-runner

Run a [Paperclip](https://github.com/paperclipai/paperclip) agent on **any
machine**. This is a capability-aware HTTP-adapter runner: a central Paperclip
server (on your always-on machine) wakes it over your Tailscale mesh, it executes
work locally using whatever that machine is good at, and reports results — usage
and cost included — back to Paperclip.

It's the piece that makes agents genuinely run **across** your computers, not just
on one. Pair it with `agent-memory-mesh` so every node shares one brain.

## How it fits

```
MacBook Pro 2026 (HQ)         MacBook Pro 2017 (Linux)      Windows laptop
┌────────────────────┐        ┌────────────────────┐        ┌────────────────────┐
│ Paperclip server   │  wake  │ paperclip-mesh-    │        │ paperclip-mesh-    │
│  + memory brain    │───────▶│ runner             │        │ runner             │
│                    │◀───────│  caps: shell,      │        │  caps: m365,motion │
│  routes work by    │ report │        memory,     │        │        ,memory     │
│  capability        │        │        render      │        │                    │
└────────────────────┘        └────────────────────┘        └────────────────────┘
        └──────────────── all over the Tailscale mesh ───────────────┘
```

## Quickstart (on each non-HQ machine)

```bash
cp .env.example .env     # set PAPERCLIP_API_URL, PAPERCLIP_API_KEY, capabilities
npm install
npm run serve            # listens on :8378 for Paperclip wakes
```

Then in Paperclip, create an HTTP-adapter agent pointed at this node's
`/invoke` endpoint (see `docs/PROTOCOL.md`), and give it the capabilities this
node advertises (see `docs/CAPABILITIES.md`).

## What's verified

The full loop is tested end-to-end against Paperclip's documented contract:
a wake POST is accepted with 202, the matching executor runs locally, and the
runner reports `succeeded`/`failed` (with usage/cost) to
`/api/heartbeat-runs/{runId}/callback`.

## Make it yours (clean GitHub authoring history)

Ships without git history so your first commit is yours:

```bash
git init
git config user.name "Your Name"
git config user.email "you@example.com"
git add -A && git commit -m "Initial commit: paperclip mesh runner"
git remote add origin git@github.com:<you>/paperclip-mesh-runner.git
git push -u origin main
```

## License

MIT (recommended) — add a LICENSE with your name.
