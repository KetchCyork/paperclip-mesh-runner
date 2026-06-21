# paperclip-mesh-runner

`paperclip-mesh-runner` turns any machine into a remote capability node for a central Paperclip or Agent OS host.

It runs on remote machines, advertises the capabilities available on that machine, accepts work over a secure mesh, executes it locally, and reports results back to the host.

## What this repo does

- Runs a lightweight HTTP server that receives agent execution requests.
- Supports capability-aware execution so each node declares what it can do.
- Reports execution status and usage back to the central host.
- Works over a secure private mesh such as Tailscale.
- Can be extended to support remote memory/source ingestion nodes.

## Capabilities

- Remote task execution for Paperclip agents.
- Local execution of shell, memory, local-model, ingest, and connector workloads.
- Mesh-aware node registration and health.
- `ingest` capability: indexes documents into the shared memory brain via the memory-mesh API.
- `connector` capability: reports health of M365 auth, OneDrive folder mount, and memory mesh reachability.

## Installation

```bash
cd paperclip-mesh-runner
cp .env.example .env
npm install
npm run serve
```

Update `.env` with:
- `PAPERCLIP_API_URL`
- `PAPERCLIP_API_KEY`
- node capabilities

Then configure your central host to call the runner's `/invoke` endpoint.

## Documentation

- `docs/PROTOCOL.md` — runner invoke contract (invoke endpoint, callback, auth).
- `docs/CAPABILITIES.md` — capability declaration format and machine routing guide.
- `docs/MEMORY-INGESTION.md` — cross-machine memory ingestion setup for the Windows node (`ingest` + `connector` capabilities).

## Notes

This repo is intended to work as part of a broader mesh-enabled Agent OS ecosystem with a shared memory brain and remote source ingestion.
