import type { MouseEvent, RefObject } from 'react';

export interface UseMeasuredColumnResizeResult {
  /** Attach to the header `<tr>` whose cells seed the initial column widths. */
  headerRowRef: RefObject<HTMLTableRowElement | null>;
  widths: number[];
  onResizeStart: (colIndex: number) => (e: MouseEvent) => void;
  /** True once natural widths have been measured and a fixed layout can apply. */
  measured: boolean;
  /** Sum of measured widths — set as the table width under `table-fixed`. */
  totalWidth: number | undefined;
}
