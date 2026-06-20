/**
 * memory executor — answers a task by querying the shared memory mesh.
 * Capability: "memory". Calls the agent-memory-mesh HTTP API over the tailnet.
 */
import type { Executor } from "./types.js";

const memory: Executor = {
  capability: "memory",
  description: "Search the shared memory brain and return relevant passages.",
  async run(task, ctx) {
    if (!ctx.memoryUrl) return { output: "MEMORY_URL is not configured on this node." };
    const query = String((task.raw.query as string) ?? task.title ?? task.body).trim();
    const res = await fetch(`${ctx.memoryUrl.replace(/\/$/, "")}/search`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(ctx.memoryApiKey ? { "X-Api-Key": ctx.memoryApiKey } : {}),
      },
      body: JSON.stringify({ query, k: 8 }),
    });
    if (!res.ok) return { output: `Memory query failed: ${res.status} ${await res.text()}` };
    const data: any = await res.json();
    const hits = Array.isArray(data.hits) ? data.hits : [];
    const output = hits.length
      ? hits.map((h: any) => `- (${h.chunk?.notePath}) ${h.chunk?.text}`).join("\n")
      : "No relevant memory found.";
    return { output };
  },
};

export default memory;
