/**
 * Mesh runner config
 * ------------------
 * One runner process per machine. It registers as an HTTP-adapter agent in
 * Paperclip; Paperclip "wakes" it by POSTing a run to this runner, and the
 * runner reports back to Paperclip's callback endpoint.
 *
 * Env names mirror Paperclip's own injected variables where they exist, so the
 * same runner works whether values come from .env or from Paperclip.
 */
import { hostname } from "node:os";

function env(name: string, fallback = ""): string {
  return process.env[name] ?? fallback;
}

export interface RunnerConfig {
  /** Paperclip REST API base, e.g. http://mac-2026.<tailnet>.ts.net:3100/api */
  paperclipApiUrl: string;
  /** Long-lived agent API key minted in Paperclip for THIS node's agent. */
  agentApiKey: string;
  /** Optional: this node's Paperclip agent id (for self lookups). */
  agentId: string;

  /** Where this runner listens for Paperclip's wake POSTs. */
  host: string;
  port: number;
  /** Shared secret Paperclip must present to wake this runner (X-Runner-Key). */
  inboundKey: string;

  /** A human label for this machine, surfaced in logs/results. */
  nodeName: string;
  /** What this machine can do. Tasks are matched to capabilities. */
  capabilities: string[];

  /** Optional: memory mesh HTTP endpoint for the `memory` executor. */
  memoryUrl: string;
  memoryApiKey: string;
  /** Optional: Ollama endpoint for the `local-model` executor. */
  ollamaUrl: string;
  /** Path to the MSAL token cache from the o365 plugin (used by connector executor). */
  m365TokenCachePath: string;
  /** Local OneDrive sync folder path (used by connector executor). */
  oneDriveWatchPath: string;
}

export function loadConfig(): RunnerConfig {
  return {
    paperclipApiUrl: env("PAPERCLIP_API_URL", "http://127.0.0.1:3100/api"),
    agentApiKey: env("PAPERCLIP_API_KEY"),
    agentId: env("PAPERCLIP_AGENT_ID"),

    host: env("RUNNER_HOST", "127.0.0.1"),
    port: Number(env("RUNNER_PORT", "8378")),
    inboundKey: env("RUNNER_INBOUND_KEY"),

    nodeName: env("RUNNER_NODE_NAME", hostname()),
    capabilities: env("RUNNER_CAPABILITIES", "shell")
      .split(",").map((s) => s.trim()).filter(Boolean),

    memoryUrl: env("MEMORY_URL"),
    memoryApiKey: env("MEMORY_API_KEY"),
    ollamaUrl: env("OLLAMA_URL", "http://localhost:11434"),
    m365TokenCachePath: env("M365_TOKEN_CACHE_PATH"),
    oneDriveWatchPath: env("ONEDRIVE_WATCH_PATH"),
  };
}
