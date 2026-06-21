/**
 * Executors
 * ---------
 * An executor is a local capability this machine offers (run a shell command,
 * call a local model, query the memory mesh, render a video, ...). The runner
 * picks one based on the task's requested capability, runs it, and turns the
 * outcome into a Paperclip run result.
 *
 * Add a capability by writing one file that default-exports an Executor and
 * registering it — same drop-in idea as skills.
 */
import type { RunUsage } from "../paperclip-client.js";

/** The context Paperclip sends when it wakes this runner. */
export interface WakeContext {
  runId: string;
  agentId: string;
  /** Free-form task context from Paperclip (title/body/links/etc.). */
  context: Record<string, unknown>;
}

/** Normalized task fields pulled out of the wake context for convenience. */
export interface Task {
  id?: string;
  title: string;
  body: string;
  /** Requested capability, if the task/profile specifies one. */
  capability?: string;
  /** The raw context, for executors that need more. */
  raw: Record<string, unknown>;
}

export interface ExecutorResult {
  output: string;
  usage?: RunUsage;
  costUsd?: number;
  model?: string;
  provider?: string;
}

export interface ExecutorContext {
  nodeName: string;
  memoryUrl: string;
  memoryApiKey: string;
  ollamaUrl: string;
  /** Path to the MSAL token cache file from the o365 plugin (for connector health check). */
  m365TokenCachePath: string;
  /** Local OneDrive sync folder path to watch for document ingestion. */
  oneDriveWatchPath: string;
}

export interface Executor {
  /** Capability name, matched against the task's requested capability. */
  capability: string;
  description: string;
  run: (task: Task, ctx: ExecutorContext) => Promise<ExecutorResult>;
}
