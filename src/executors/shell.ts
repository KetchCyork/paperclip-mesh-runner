/**
 * shell executor — runs a whitelisted-ish shell command locally.
 * Capability: "shell". The command comes from the task body's first line or a
 * `command` field in the context. Destructive use is the operator's responsibility;
 * keep this node's agent key scoped and its capabilities minimal.
 */
import { exec } from "node:child_process";
import { promisify } from "node:util";
import type { Executor } from "./types.js";

const run = promisify(exec);

const shell: Executor = {
  capability: "shell",
  description: "Run a shell command on this machine and capture output.",
  async run(task) {
    const cmd = String((task.raw.command as string) ?? task.body).trim();
    if (!cmd) return { output: "No command provided." };
    try {
      const { stdout, stderr } = await run(cmd, { timeout: 120_000, maxBuffer: 4 * 1024 * 1024 });
      return { output: (stdout || "") + (stderr ? `\n[stderr]\n${stderr}` : "") };
    } catch (err: any) {
      return { output: `Command failed: ${err?.message ?? String(err)}` };
    }
  },
};

export default shell;
