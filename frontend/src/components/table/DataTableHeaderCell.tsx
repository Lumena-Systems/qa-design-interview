import { ChevronDown, ChevronsUpDown, ChevronUp } from 'lucide-react';

import { TableHead, cn } from '@lumena/ui';

import type { DataTableHeaderAlign, DataTableHeaderCellProps } from '@/types';

const ALIGN_CLASS: Record<DataTableHeaderAlign, string> = {
  left: 'text-left justify-start',
  right: 'text-right justify-end',
  center: 'text-center justify-center',
};

/**
 * Shared header cell for data tables — renders an optional sort control (with
 * direction indicator) and an optional column-resize drag handle. Used both by
 * WorklistTable and by tables that hand-render their own rows, so the sort and
 * resize affordances look and behave identically everywhere.
 */
export function DataTableHeaderCell({
  columnKey,
  label,
  sortKey,
  sortDir,
  onSort,
  onResizeStart,
  align = 'left',
  className,
}: DataTableHeaderCellProps) {
  const isActiveSort = sortKey === columnKey;
  const alignClass = ALIGN_CLASS[align];

  return (
    <TableHead
      className={cn('relative', alignClass, className)}
      aria-sort={isActiveSort ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      {onSort ? (
        <button
          type="button"
          onClick={() => onSort(columnKey)}
          className={cn(
            'flex w-full items-center gap-1 select-none hover:text-foreground',
            alignClass,
          )}
        >
          <span className="truncate">{label}</span>
          <span className="shrink-0">
            {isActiveSort ? (
              sortDir === 'asc' ? (
                <ChevronUp className="size-3" />
              ) : (
                <ChevronDown className="size-3" />
              )
            ) : (
              <ChevronsUpDown className="size-3 opacity-40" />
            )}
          </span>
        </button>
      ) : (
        <span className={cn('flex items-center truncate', alignClass)}>{label}</span>
      )}

      {onResizeStart && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize column"
          onMouseDown={onResizeStart}
          className="absolute inset-y-0 right-0 z-10 w-1.5 cursor-col-resize select-none hover:bg-border active:bg-accent"
        />
      )}
    </TableHead>
  );
}
