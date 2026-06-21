/**
 * Runner
 * ------
 * The async half of the loop. Given a wake from Paperclip, it normalizes the
 * task, runs the matching local executor, and reports the outcome back to
 * Paperclip's callback — including usage/cost so budgets stay accurate.
 */
import type { RunnerConfig } from "./config.js";
import { PaperclipClient } from "./paperclip-client.js";
import { ExecutorRegistry } from "./executors/registry.js";
import type { ExecutorContext, Task, WakeContext } from "./executors/types.js";

export class Runner {
  private client: PaperclipClient;
  private registry: ExecutorRegistry;
  private exCtx: ExecutorContext;

  constructor(private cfg: RunnerConfig) {
    this.client = new PaperclipClient(cfg);
    this.registry = new ExecutorRegistry(cfg.capabilities);
    this.exCtx = {
      nodeName: cfg.nodeName,
      memoryUrl: cfg.memoryUrl,
      memoryApiKey: cfg.memoryApiKey,
      ollamaUrl: cfg.ollamaUrl,
      m365TokenCachePath: cfg.m365TokenCachePath,
      oneDriveWatchPath: cfg.oneDriveWatchPath,
    };
  }

  capabilities(): string[] { return this.registry.available(); }

  /** Pull a normalized Task out of Paperclip's free-form wake context. */
  private toTask(wake: WakeContext): Task {
    const c = wake.context ?? {};
    const pick = (...keys: string[]) =>
      keys.map((k) => c[k]).find((v) => typeof v === "string") as string | undefined;
    return {
      id: pick("taskId", "issueId", "id"),
      title: pick("taskTitle", "title") ?? "",
      body: pick("taskBody", "body", "instructions") ?? "",
      capability: pick("capability", "skill"),
      raw: c,
    };
  }

  /** Execute a wake end-to-end and report back. Never throws to the caller. */
  async handle(wake: WakeContext): Promise<void> {
    const task = this.toTask(wake);
    try {
      const executor = this.registry.select(task);
      console.log(`[runner] run ${wake.runId}: "${task.title || task.body.slice(0, 60)}" -> ${executor.capability}`);
      const r = await executor.run(task, this.exCtx);
      await this.client.reportRun(wake.runId, {
        status: "succeeded",
        result: `[${this.cfg.nodeName}/${executor.capability}] ${r.output}`.slice(0, 100_000),
        usage: r.usage,
        costUsd: r.costUsd,
        model: r.model,
        provider: r.provider,
      });
      console.log(`[runner] run ${wake.runId}: reported succeeded`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[runner] run ${wake.runId}: failed: ${msg}`);
      try {
        await this.client.reportRun(wake.runId, {
          status: "failed",
          errorMessage: `[${this.cfg.nodeName}] ${msg}`,
        });
      } catch (reportErr) {
        console.error(`[runner] run ${wake.runId}: could not report failure: ${String(reportErr)}`);
      }
    }
  }
}
