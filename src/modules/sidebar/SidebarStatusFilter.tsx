import type { TFunction } from 'i18next';

import type { SessionStatusFilter } from '@/modules/sidebar/utils/sidebarProjectFormatting';
import { cn } from '@/shared/utils';

type Props = {
  value: SessionStatusFilter;
  /** Conversations per state; a state with none is not offered. */
  counts: Partial<Record<SessionStatusFilter, number>>;
  onChange: (value: SessionStatusFilter) => void;
  t: TFunction;
};

// Same dot colors as the status line under each conversation.
const OPTIONS: Array<{ value: SessionStatusFilter; labelKey: string; fallback: string; dot: string | null }> = [
  { value: 'all', labelKey: 'common:live.filter.all', fallback: 'All', dot: null },
  { value: 'working', labelKey: 'common:live.state.working', fallback: 'Working', dot: 'bg-blue-500' },
  { value: 'background', labelKey: 'common:live.state.background', fallback: 'Background', dot: 'bg-indigo-500' },
  { value: 'scheduled', labelKey: 'common:live.state.scheduled', fallback: 'Scheduled', dot: 'bg-slate-400' },
  { value: 'blocked', labelKey: 'common:live.state.blocked', fallback: 'Waiting for you', dot: 'bg-amber-500' },
  { value: 'done', labelKey: 'common:live.state.done', fallback: 'Done', dot: 'bg-green-500' },
  { value: 'failed', labelKey: 'common:live.state.failed', fallback: 'Failed', dot: 'bg-red-500' },
  { value: 'stopped', labelKey: 'common:live.state.stopped', fallback: 'Stopped', dot: 'bg-muted-foreground/50' },
];

/**
 * CloudCLI live: rendered by the sidebar header under the mode tabs. Shows
 * only the conversations whose job is in the chosen state.
 */
export default function SidebarStatusFilter({ value, counts, onChange, t }: Props) {
  // All, the states some conversation is in, and the chosen one (so it can be left).
  const shown = OPTIONS.filter((option) => option.value === 'all' || option.value === value || (counts[option.value] ?? 0) > 0);
  return (
    <div
      role="group"
      aria-label={t('common:live.filter.label', { defaultValue: 'Filter by status' })}
      className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]"
    >
      {shown.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex min-h-7 flex-shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors',
              active
                ? 'border-primary/40 bg-primary/10 text-foreground'
                : 'border-border/60 text-muted-foreground hover:bg-accent hover:text-foreground',
            )}
          >
            {option.dot && <span className={cn('h-1.5 w-1.5 rounded-full', option.dot)} aria-hidden />}
            {t(option.labelKey, { defaultValue: option.fallback })}
            {option.value !== 'all' && (
              <span className="tabular-nums text-muted-foreground/70">{counts[option.value] ?? 0}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
