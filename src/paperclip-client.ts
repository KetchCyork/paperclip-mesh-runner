/**
 * Paperclip client
 * ----------------
 * Every call to Paperclip lives here, so if their API shifts between versions
 * you change one file. Endpoints/payloads follow Paperclip's published HTTP
 * adapter + REST docs (heartbeat-runs callback, agents/me, comments). Agent-key
 * auth is scoped to agent-level actions; board-level mutations are intentionally
 * not attempted here (they require a board session). See docs/PROTOCOL.md.
 */
import type { RunnerConfig } from "./config.js";

export interface RunUsage {
  inputTokens?: number;
  outputTokens?: number;
  cachedInputTokens?: number;
}

export interface RunResult {
  status: "succeeded" | "failed";
  result?: string;
  errorMessage?: string;
  usage?: RunUsage;
  costUsd?: number;
  model?: string;
  provider?: string;
}

export class PaperclipClient {
  constructor(private cfg: RunnerConfig) {}

  private headers(runId?: string): Record<string, string> {
    const h: Record<string, string> = {
      "Authorization": `Bearer ${this.cfg.agentApiKey}`,
      "Content-Type": "application/json",
    };
    // Mutations during a run are linked to it for Paperclip's audit trail.
    if (runId) h["X-Paperclip-Run-Id"] = runId;
    return h;
  }

  /** GET /agents/me — confirm identity, role, status, budget, assigned issues. */
  async me(): Promise<unknown> {
    const res = await fetch(`${this.cfg.paperclipApiUrl}/agents/me`, { headers: this.headers() });
    if (!res.ok) throw new Error(`agents/me ${res.status}: ${await res.text()}`);
    return res.json();
  }

  /** Post a comment on the run's issue (agent-scoped; used for handoffs/notes). */
  async comment(issueId: string, body: string, runId?: string): Promise<void> {
    const res = await fetch(`${this.cfg.paperclipApiUrl}/issues/${issueId}/comments`, {
      method: "POST",
      headers: this.headers(runId),
      body: JSON.stringify({ body }),
    });
    if (!res.ok) throw new Error(`comment ${res.status}: ${await res.text()}`);
  }

  /** Report run completion to Paperclip's heartbeat-run callback. */
  async reportRun(runId: string, result: RunResult): Promise<void> {
    const res = await fetch(`${this.cfg.paperclipApiUrl}/heartbeat-runs/${runId}/callback`, {
      method: "POST",
      headers: this.headers(runId),
      body: JSON.stringify(result),
    });
    if (!res.ok) throw new Error(`callback ${res.status}: ${await res.text()}`);
  }
}
