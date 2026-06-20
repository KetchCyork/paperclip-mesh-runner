/**
 * local-model executor — runs the task through a local model via Ollama.
 * Capability: "local-model". Good for private, free inference on a capable node.
 */
import type { Executor } from "./types.js";

const localModel: Executor = {
  capability: "local-model",
  description: "Answer the task using a local model served by Ollama.",
  async run(task, ctx) {
    const model = String((task.raw.model as string) ?? "llama3.1");
    const prompt = `${task.title}\n\n${task.body}`.trim();
    const res = await fetch(`${ctx.ollamaUrl.replace(/\/$/, "")}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], stream: false }),
    });
    if (!res.ok) return { output: `Ollama failed: ${res.status} ${await res.text()}` };
    const data: any = await res.json();
    return {
      output: data.message?.content ?? "",
      model,
      provider: "ollama",
      usage: {
        inputTokens: data.prompt_eval_count,
        outputTokens: data.eval_count,
      },
    };
  },
};

export default localModel;
