/**
 * HTTP server (the wake endpoint)
 * -------------------------------
 * Implements Paperclip's HTTP-adapter contract: Paperclip POSTs a run here,
 * we accept immediately with 202, then execute asynchronously and report back
 * via the runner. Bind this to the tailnet so the Paperclip server (on HQ) can
 * reach it; protect it with RUNNER_INBOUND_KEY.
 *
 *   POST /invoke   { runId, agentId, context }  -> 202 { status: "accepted", runId }
 *   GET  /health                                 -> { ok, node, capabilities }
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { RunnerConfig } from "./config.js";
import { Runner } from "./runner.js";
import type { WakeContext } from "./executors/types.js";

function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<any> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export function startServer(cfg: RunnerConfig): void {
  const runner = new Runner(cfg);

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", `http://${req.headers.host}`);

      if (req.method === "GET" && url.pathname === "/health") {
        return send(res, 200, { ok: true, node: cfg.nodeName, capabilities: runner.capabilities() });
      }

      if (req.method === "POST" && url.pathname === "/invoke") {
        // Authenticate Paperclip's wake call.
        if (cfg.inboundKey && req.headers["x-runner-key"] !== cfg.inboundKey) {
          return send(res, 401, { error: "unauthorized" });
        }
        const body = await readJson(req);
        const runId = String(body.runId ?? "");
        if (!runId) return send(res, 400, { error: "runId is required" });

        const wake: WakeContext = {
          runId,
          agentId: String(body.agentId ?? cfg.agentId),
          context: (body.context ?? {}) as Record<string, unknown>,
        };

        // Accept immediately; do the work after responding (fire-and-forget).
        send(res, 202, { status: "accepted", runId });
        void runner.handle(wake);
        return;
      }

      return send(res, 404, { error: "not found" });
    } catch (err) {
      return send(res, 500, { error: String(err) });
    }
  });

  server.listen(cfg.port, cfg.host, () => {
    const where = cfg.host === "127.0.0.1" ? "loopback only" : "shared on the tailnet";
    console.log(
      `[runner] node "${cfg.nodeName}" listening on http://${cfg.host}:${cfg.port} (${where})\n` +
      `[runner] capabilities: ${runner.capabilities().join(", ") || "(none!)"}\n` +
      `[runner] reporting to: ${cfg.paperclipApiUrl}`
    );
    if (!cfg.inboundKey && cfg.host !== "127.0.0.1") {
      console.warn("[runner] WARNING: exposed beyond loopback with no RUNNER_INBOUND_KEY set.");
    }
    if (!cfg.agentApiKey) {
      console.warn("[runner] WARNING: PAPERCLIP_API_KEY not set — callbacks will fail.");
    }
  });
}
