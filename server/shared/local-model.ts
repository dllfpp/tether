import type { ProviderModelOption } from '@/shared/types.js';

/**
 * CloudCLI live: a local model (Ollama) in the Claude model menu. Ollama
 * speaks the Anthropic Messages API, so Claude Code runs against it when its
 * env points there. Shown only when TETHER_OLLAMA_URL and TETHER_OLLAMA_MODEL
 * are set; the menu value is `ollama/<model>`.
 */
const PREFIX = 'ollama/';

function config(): { url: string; model: string } | null {
  const url = process.env.TETHER_OLLAMA_URL?.trim();
  const model = process.env.TETHER_OLLAMA_MODEL?.trim();
  return url && model ? { url, model } : null;
}

/** Used by the Claude model catalog: the menu entry, or null when not configured. */
export function localModelOption(): ProviderModelOption | null {
  const local = config();
  if (!local) return null;
  return {
    value: `${PREFIX}${local.model}`,
    label: process.env.TETHER_OLLAMA_LABEL?.trim() || `${local.model} (Ollama)`,
    description: `${local.model} on the local Ollama server. No Claude usage.`,
  };
}

/**
 * Used by the SDK runtime and the job launcher: for a local menu value, the
 * model name Ollama knows and the env that sends Claude Code there. Null for
 * every Claude model.
 */
export function resolveLocalModel(value: string | null | undefined): { model: string; env: Record<string, string> } | null {
  const local = config();
  if (!local || typeof value !== 'string' || !value.startsWith(PREFIX)) return null;
  return {
    model: value.slice(PREFIX.length),
    env: { ANTHROPIC_BASE_URL: local.url, ANTHROPIC_AUTH_TOKEN: 'ollama' },
  };
}
