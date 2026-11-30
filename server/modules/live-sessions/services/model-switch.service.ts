import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { deliverToJob } from '@/modules/live-sessions/services/live-inject.service.js';

/**
 * CloudCLI live: picking another model in a job's chat. A job keeps the model
 * it started with, so the composer's choice would otherwise be ignored: the
 * job is told `/model` first (same job, same history). Claude Code also saves
 * that choice as the default for new sessions, so the default is put back
 * right after.
 */

const CLAUDE_FAMILY = /(opus|fable|sonnet|haiku)/i;

/** @internal The model family a name belongs to, for "is this a change?". */
export function modelFamily(name: string): string {
  const lower = name.toLowerCase();
  if (lower === 'opusplan') return 'opus';
  return CLAUDE_FAMILY.exec(lower)?.[1] ?? lower;
}

/** The model of the transcript's last answer, or null before any answer. */
async function lastAnsweredModel(transcriptPath: string | null | undefined): Promise<string | null> {
  if (!transcriptPath) return null;
  let raw: string;
  try {
    const handle = await fs.open(transcriptPath, 'r');
    try {
      const { size } = await handle.stat();
      const length = Math.min(size, 2_000_000);
      const buffer = Buffer.alloc(length);
      await handle.read(buffer, 0, length, size - length);
      raw = buffer.toString('utf8');
    } finally {
      await handle.close();
    }
  } catch {
    return null;
  }
  const lines = raw.split('\n');
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    if (!lines[index].includes('"assistant"')) continue;
    try {
      const entry = JSON.parse(lines[index]) as { type?: string; message?: { model?: unknown } };
      const model = entry.type === 'assistant' ? entry.message?.model : null;
      if (typeof model === 'string' && model && model !== '<synthetic>') return model;
    } catch {
      // a line cut by the read window, or being written
    }
  }
  return null;
}

const settingsFile = () => path.join(os.homedir(), '.claude', 'settings.json');

async function readDefaultModel(): Promise<unknown> {
  try {
    return (JSON.parse(await fs.readFile(settingsFile(), 'utf8')) as { model?: unknown }).model;
  } catch {
    return undefined;
  }
}

/** `/model` saves its choice as the default for new sessions: put the old one back. */
async function restoreDefaultModel(previous: unknown): Promise<void> {
  try {
    const settings = JSON.parse(await fs.readFile(settingsFile(), 'utf8')) as Record<string, unknown>;
    if (settings.model === previous) return;
    if (previous === undefined) delete settings.model;
    else settings.model = previous;
    const temp = `${settingsFile()}.tether-${process.pid}`;
    await fs.writeFile(temp, `${JSON.stringify(settings, null, 2)}\n`);
    await fs.rename(temp, settingsFile());
  } catch (error) {
    console.warn('[model-switch] could not restore the default model:', error);
  }
}

/**
 * Used by the chat websocket before a job turn: switches the job to the
 * composer's model when it differs from the one that last answered. True when
 * the turn can go on (switched or nothing to switch), else the error.
 */
export async function switchJobModelIfNeeded(input: {
  jobId: string;
  cwd: string | null;
  transcriptPath: string | null;
  requestedModel: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const requested = input.requestedModel?.trim();
  if (!requested || requested === 'default' || requested === 'best') return { ok: true };
  const current = await lastAnsweredModel(input.transcriptPath);
  if (!current || modelFamily(current) === modelFamily(requested)) return { ok: true };

  const previousDefault = await readDefaultModel();
  const result = await deliverToJob({ jobId: input.jobId, cwd: input.cwd, transcriptPath: input.transcriptPath, text: `/model ${requested}` });
  await restoreDefaultModel(previousDefault);
  return result.delivered ? { ok: true } : { ok: false, error: result.error ?? 'Could not switch the model.' };
}
