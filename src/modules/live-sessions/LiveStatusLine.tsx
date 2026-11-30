import type { TFunction } from 'i18next';

import type { LiveSessionInfo } from '@/shared/types';
import { cn } from '@/shared/utils';

export type LiveTone = 'working' | 'blocked' | 'done' | 'failed' | 'stopped' | 'terminal' | 'background' | 'scheduled';

// Dot and label colors per tone. The label text always accompanies the color.
const LIVE_DOT_CLASS: Record<LiveTone, string> = {
  working: 'bg-blue-500',
  blocked: 'bg-amber-500',
  done: 'bg-green-500',
  failed: 'bg-red-500',
  stopped: 'bg-muted-foreground/50',
  terminal: 'bg-violet-500',
  background: 'bg-indigo-500 ring-2 ring-indigo-500/30',
  scheduled: 'bg-slate-400',
};

const LIVE_TEXT_CLASS: Record<LiveTone, string> = {
  working: 'text-blue-700 dark:text-blue-300',
  blocked: 'text-amber-700 dark:text-amber-300',
  done: 'text-green-700 dark:text-green-300',
  failed: 'text-red-700 dark:text-red-300',
  stopped: 'text-muted-foreground',
  terminal: 'text-violet-700 dark:text-violet-300',
  background: 'text-indigo-700 dark:text-indigo-300',
  scheduled: 'text-slate-600 dark:text-slate-300',
};

/**
 * The state a conversation's process is in, as LiveStatusLine shows it; null
 * when there is nothing to show. Used by the sidebar's status filter too, so
 * the filter and the label never disagree.
 */
export function liveTone(live: LiveSessionInfo | null | undefined): LiveTone | null {
  if (!live) return null;
  if (live.kind === 'interactive') return live.alive ? 'terminal' : null;
  const state = (live.state ?? '').toLowerCase();
  if (state === 'blocked' || state.includes('input')) return 'blocked';
  if (state === 'failed' || state === 'error') return 'failed';
  // Not working on a turn, but something is still open: a session cron or
  // loop that wakes the job by itself, or background shells and agents.
  if (live.alive && live.tempo !== 'active') {
    if (live.backgroundKinds?.includes('session_cron')) return 'scheduled';
    if ((live.backgroundTasks ?? 0) > 0) return 'background';
  }
  // The daemon's state wins over the process flag: a job that ended its turn
  // stays "busy" while a background command it started keeps running.
  if (live.alive && state === 'done') return 'done';
  if (live.alive && (state === 'working' || (!state && live.status === 'busy'))) return 'working';
  if (!live.alive) return 'stopped';
  return 'done';
}

const LIVE_LABEL: Record<LiveTone, [key: string, fallback: string]> = {
  working: ['live.state.working', 'Working'],
  blocked: ['live.state.blocked', 'Waiting for you'],
  done: ['live.state.done', 'Done'],
  failed: ['live.state.failed', 'Failed'],
  stopped: ['live.state.stopped', 'Stopped'],
  terminal: ['live.state.terminal', 'Open in a terminal'],
  background: ['live.state.background', 'Background'],
  scheduled: ['live.state.scheduled', 'Scheduled'],
};

function getLiveStatus(live: LiveSessionInfo, t: TFunction): { tone: LiveTone; label: string; pulse: boolean } | null {
  const tone = liveTone(live);
  if (!tone) return null;
  const [key, fallback] = LIVE_LABEL[tone];
  return { tone, label: t(key, { defaultValue: fallback }), pulse: tone === 'working' || tone === 'blocked' };
}

/** Whether LiveStatusLine draws anything (an ended terminal session has no state). */
export const hasLiveStatus = (live: LiveSessionInfo | null | undefined): boolean => (
  Boolean(live) && (live!.kind !== 'interactive' || live!.alive)
);

type LiveStatusLineProps = {
  live: LiveSessionInfo | null | undefined;
  t: TFunction;
  /** Also show the job's own one-line status after the state label. */
  showDetail?: boolean;
  size?: 'sm' | 'md';
  className?: string;
};

/**
 * Used by the sidebar module (session rows) and the workspace title:
 * a colored dot plus a state label, optionally followed by the job's status
 * line, for a conversation owned by a Claude Code process.
 */
export default function LiveStatusLine({ live, t, showDetail = true, size = 'sm', className }: LiveStatusLineProps) {
  const status = live ? getLiveStatus(live, t) : null;
  if (!status) {
    return null;
  }

  const detail = showDetail ? live?.detail : null;

  return (
    <div className={cn('flex min-w-0 items-center gap-1.5 leading-tight', size === 'sm' ? 'text-[11px]' : 'text-xs', className)}>
      <span
        aria-hidden="true"
        className={cn(
          'flex-shrink-0 rounded-full',
          size === 'sm' ? 'h-1.5 w-1.5' : 'h-2 w-2',
          LIVE_DOT_CLASS[status.tone],
          status.pulse && 'animate-pulse motion-reduce:animate-none',
        )}
      />
      <span className={cn('flex-shrink-0', size === 'sm' ? 'font-medium' : 'font-semibold', LIVE_TEXT_CLASS[status.tone])}>
        {status.label}
      </span>
      {detail && (
        <span className="min-w-0 truncate text-muted-foreground" title={detail}>
          · {detail}
        </span>
      )}
    </div>
  );
}
