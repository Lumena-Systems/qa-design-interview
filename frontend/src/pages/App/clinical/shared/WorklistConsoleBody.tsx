import type { ReactNode } from 'react';

import { Skeleton, cn } from '@lumena/ui';

export interface WorklistConsoleBodyProps {
  children: ReactNode;
  isLoading?: boolean;
  /**
   * When set, an explicit failure panel replaces the children. Worklist
   * empty-states read as affirmative compliance statements ("nothing
   * overdue") — they must never render on a failed fetch.
   */
  errorMessage?: string | null;
  loadingSkeletonRows?: number;
  className?: string;
}

/**
 * Scrollable body region for full-height console pages (F2F, Orders, Task Queue, …).
 * Pair with {@link WorklistTable} `fillHeight` — do not add `overflow-y-auto` on a parent.
 */
export function WorklistConsoleBody({
  children,
  isLoading = false,
  errorMessage = null,
  loadingSkeletonRows = 5,
  className,
}: WorklistConsoleBodyProps) {
  return (
    <div className={cn('flex min-h-0 flex-1 flex-col px-6 pb-4 pt-0', className)}>
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: loadingSkeletonRows }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-md" />
          ))}
        </div>
      ) : errorMessage ? (
        <div className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      ) : (
        children
      )}
    </div>
  );
}
