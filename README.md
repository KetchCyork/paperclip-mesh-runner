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
- Local execution of shell, memory, connector, or other skill workloads.
- Mesh-aware node registration and health.
- Integration point for source-aware remote nodes like OneDrive ingestion.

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

- `docs/PROTOCOL.md` - runner invoke contract.
- `docs/CAPABILITIES.md` - capability declaration format.

## Notes

This repo is intended to work as part of a broader mesh-enabled Agent OS ecosystem with a shared memory brain and remote source ingestion.
