/**
 * connector executor — reports health of configured source connectors on this node.
 * Capability: "connector". Checks memory mesh, M365 token cache, and OneDrive folder.
 *
 * Returns a human-readable status report suitable for Paperclip run results.
 * Expected task fields (in task.raw):
 *   verbose - "true" to include config paths in output
 */
import { existsSync } from "node:fs";
import type { Executor } from "./types.js";

const connector: Executor = {
  capability: "connector",
  description: "Report health of source connectors on this node (memory mesh, M365, OneDrive).",
  async run(task, ctx) {
    const verbose = String(task.raw.verbose ?? "").toLowerCase() === "true";
    const lines: string[] = [];

    // ── Memory mesh ──────────────────────────────────────────────────────────
    if (ctx.memoryUrl) {
      try {
        const res = await fetch(`${ctx.memoryUrl.replace(/\/$/, "")}/health`, {
          signal: AbortSignal.timeout(4000),
        });
        lines.push(`memory-mesh: ${res.ok ? "OK" : `HTTP ${res.status}`}${verbose ? ` (${ctx.memoryUrl})` : ""}`);
      } catch {
        lines.push(`memory-mesh: UNREACHABLE${verbose ? ` (${ctx.memoryUrl})` : ""}`);
      }
    } else {
      lines.push("memory-mesh: not configured (set MEMORY_URL)");
    }

    // ── M365 token cache ─────────────────────────────────────────────────────
    if (ctx.m365TokenCachePath) {
      const exists = existsSync(ctx.m365TokenCachePath);
      lines.push(
        `m365-token: ${exists ? "cached — auth ready" : "NOT FOUND — run `npm run login` in o365 plugin/"}` +
        (verbose ? ` (${ctx.m365TokenCachePath})` : ""),
      );
    } else {
      lines.push("m365-token: not configured (set M365_TOKEN_CACHE_PATH)");
    }

    // ── OneDrive local folder ────────────────────────────────────────────────
    if (ctx.oneDriveWatchPath) {
      const exists = existsSync(ctx.oneDriveWatchPath);
      lines.push(
        `onedrive-folder: ${exists ? "mounted" : "NOT FOUND — check OneDrive sync"}` +
        (verbose ? ` (${ctx.oneDriveWatchPath})` : ""),
      );
    } else {
      lines.push("onedrive-folder: not configured (set ONEDRIVE_WATCH_PATH)");
    }

    return { output: lines.map((l) => `- ${l}`).join("\n") };
  },
};

export default connector;
