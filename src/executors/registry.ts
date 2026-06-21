/**
 * Executor registry
 * -----------------
 * Holds the executors this node offers and selects one for a task. Selection
 * order: the task's explicit capability -> the node's first configured
 * capability that has an executor -> a clear error.
 */
import type { Executor, Task } from "./types.js";
import shell from "./shell.js";
import memory from "./memory.js";
import localModel from "./local-model.js";
import ingest from "./ingest.js";
import connector from "./connector.js";

const BUILTIN: Executor[] = [shell, memory, localModel, ingest, connector];

export class ExecutorRegistry {
  private byCap = new Map<string, Executor>();

  /** `capabilities` are the ones this node advertises (from config). */
  constructor(capabilities: string[], extra: Executor[] = []) {
    for (const e of [...BUILTIN, ...extra]) this.byCap.set(e.capability, e);
    // Keep only executors this node is configured to offer.
    const allowed = new Set(capabilities);
    for (const cap of [...this.byCap.keys()]) {
      if (!allowed.has(cap)) this.byCap.delete(cap);
    }
  }

  available(): string[] { return [...this.byCap.keys()]; }

  select(task: Task): Executor {
    if (task.capability && this.byCap.has(task.capability)) {
      return this.byCap.get(task.capability)!;
    }
    const first = this.byCap.values().next().value as Executor | undefined;
    if (!first) throw new Error("This node has no executors enabled (check RUNNER_CAPABILITIES).");
    if (task.capability) {
      // Requested a capability this node doesn't have — be explicit.
      throw new Error(
        `Task requested capability "${task.capability}" not available on this node ` +
        `(${[...this.byCap.keys()].join(", ") || "none"}).`
      );
    }
    return first;
  }
}
