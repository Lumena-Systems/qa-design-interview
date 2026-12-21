import { cn } from '@lumena/ui';

import { useCheckChangeLog } from '@/api';

import { describeChangeLogEntry } from './check-catalog-format';

/**
 * The check's governance history as a comments-and-events feed: automated
 * calibration events (recommendation shifts) and user overrides, each showing
 * what changed and — when one was required — why. Append-only; newest first.
 */
export function ActivityLog({ checkId }: { checkId: string }) {
  const { data, isLoading } = useCheckChangeLog(checkId, true);
  const entries = data ?? [];

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-foreground">Activity</h3>
      {isLoading ? (
        <p className="text-xs text-muted-foreground">Loading activity…</p>
      ) : entries.length === 0 ? (
        <p className="text-xs text-muted-foreground">No recorded changes yet.</p>
      ) : (
        <ol className="flex flex-col gap-3 border-l border-border/60 pl-4">
          {entries.map((e) => {
            const d = describeChangeLogEntry(e);
            return (
              <li key={e.id} className="relative">
                <span
                  className={cn(
                    'absolute -left-[21px] top-1 size-2 rounded-full ring-2 ring-background',
                    d.system ? 'bg-blue-500' : 'bg-muted-foreground/50',
                  )}
                  aria-hidden
                />
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-xs font-medium text-foreground">{d.actor}</span>
                  <span className="text-xs text-muted-foreground">{d.summary}</span>
                  <span className="ml-auto text-[11px] text-muted-foreground">
                    {new Date(e.createdAt).toLocaleString()}
                  </span>
                </div>
                {e.reason && (
                  <p className="mt-1 rounded-md bg-muted/40 px-2 py-1 text-xs text-foreground">{e.reason}</p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
