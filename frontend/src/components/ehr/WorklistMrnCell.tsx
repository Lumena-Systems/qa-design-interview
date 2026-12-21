import { cn } from '@lumena/ui';

import type { WorklistMrnCellProps } from '@/types';

/** Standard worklist MRN column cell. */
export function WorklistMrnCell({ mrn, className }: WorklistMrnCellProps) {
  const value = mrn?.trim();
  return (
    <span className={cn('font-mono text-xs tabular-nums text-muted-foreground', className)}>
      {value ? value : '—'}
    </span>
  );
}
