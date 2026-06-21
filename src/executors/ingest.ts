/**
 * ingest executor — indexes a document into the shared memory brain.
 * Capability: "ingest". Calls the agent-memory-mesh /index endpoint.
 *
 * Expected task fields (in task.raw):
 *   content   - text to index (required)
 *   source    - descriptive label, e.g. "onedrive/proposals/q3.docx"
 *   notePath  - vault path to store under (defaults to source)
 */
import type { Executor } from "./types.js";

const ingest: Executor = {
  capability: "ingest",
  description: "Index a document into the shared memory brain via the memory mesh API.",
  async run(task, ctx) {
    if (!ctx.memoryUrl) return { output: "MEMORY_URL is not configured on this node." };

    const content = String(task.raw.content ?? task.body ?? "").trim();
    if (!content) return { output: "No content provided. Set task.raw.content or task body." };

    const source  = String(task.raw.source  ?? task.title ?? "ingest");
    const notePath = String(task.raw.notePath ?? source);

    const res = await fetch(`${ctx.memoryUrl.replace(/\/$/, "")}/index`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(ctx.memoryApiKey ? { "X-Api-Key": ctx.memoryApiKey } : {}),
      },
      body: JSON.stringify({ content, source, notePath }),
    });

    if (!res.ok) return { output: `Ingest failed: ${res.status} ${await res.text()}` };
    const data = await res.json() as Record<string, unknown>;
    const chunks = typeof data.chunks === "number" ? data.chunks : "?";
    return { output: `Indexed "${source}": ${chunks} chunk(s) stored in memory brain.` };
  },
};

export default ingest;
