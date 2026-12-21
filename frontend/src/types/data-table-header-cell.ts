import type { MouseEvent, ReactNode } from 'react';

import type { SortDirection } from './use-table-sort';

export type DataTableHeaderAlign = 'left' | 'right' | 'center';

export interface DataTableHeaderCellProps {
  columnKey: string;
  label: ReactNode;
  /** Active sort column key for the table; `null` when nothing is sorted. */
  sortKey: string | null;
  sortDir: SortDirection;
  /** When provided the header is sortable and clicking calls this with `columnKey`. */
  onSort?: (key: string) => void;
  /** When provided a drag handle is rendered on the cell's trailing edge. */
  onResizeStart?: (e: MouseEvent) => void;
  align?: DataTableHeaderAlign;
  className?: string;
}
