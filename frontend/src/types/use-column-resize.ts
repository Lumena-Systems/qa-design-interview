import type { MouseEvent } from 'react';

export interface UseColumnResizeResult {
  widths: number[];
  onResizeStart: (colIndex: number) => (e: MouseEvent) => void;
  /** Replace all widths at once — used to seed measured widths after first layout. */
  setWidths: (widths: number[]) => void;
}
