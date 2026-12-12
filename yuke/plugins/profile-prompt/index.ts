import { readTextFile } from "yuke:fs";
import type { Catalog, PluginContext, SessionContext } from "yuke:plugins";

const promptPath = decodeURIComponent(new URL("../../SYSTEM.md", import.meta.url).pathname);

const roles: Readonly<Record<string, string>> = {
  "claude-bridge/haiku": "Quick read-only scans and extraction.",
  "claude-bridge/sonnet": "Scouting, focused reviews, and bounded edits with checks.",
  "claude-bridge/opus": "Ambiguous debugging, cross-cutting implementation, and independent review.",
  "claude-bridge/fable": "Hard investigations requiring deeper reasoning.",
  "openai-codex/gpt-6-luna": "Read-only scans, log triage, and tightly specified mechanical edits. Start at high effort.",
  "openai-codex/gpt-6.2-sol": "Everyday implementation and verification, including multistep work.",
  "openai-codex/gpt-6.3-astra": "Hard investigations and a cross-family reviewer for Claude-written changes.",
};

let catalog: Catalog;

export function apply(context: PluginContext): void {
  catalog = context.get("catalog");
}

export function session(context: SessionContext): void {
  context.addHook("prompt.build", async (event) => {
    const base = (await readTextFile(promptPath, { signal: context.signal })).trim();
    return { sections: { ...event.sections, base } };
  });

  context.tools.add({
    name: "model_catalog",
    description: "List ready Yuke models, input types, tool support, reasoning choices, and task guidance. Use when model selection matters. The subagents plugin names which models it can spawn.",
    deferLoading: true,
    concurrency: "parallel",
    inputSchema: { type: "object", properties: {
      provider: { type: "string", description: "Optional provider ID, such as openai-codex." },
    } },
    async execute({ provider }, { signal }) {
      signal.throwIfAborted();
      const { providers } = await catalog.list();
      signal.throwIfAborted();
      const models = providers.filter((item) => provider === undefined || item.id === provider)
        .flatMap((item) => item.models.map((model) => {
          const id = `${item.id}/${model.id}`;
          return {
            id, role: roles[id], reasoning: model.reasoning.map(({ level }) => level),
            tools: model.tools, toolSearch: model.toolSearch, input: model.input,
            contextWindow: model.contextWindow,
          };
        }));
      return models.length ? JSON.stringify(models) : "No ready models match that provider.";
    },
  });
}
