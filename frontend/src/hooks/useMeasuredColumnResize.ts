import { useLayoutEffect, useRef } from 'react';

import { useColumnResize } from '@/hooks/useColumnResize';
import type { UseMeasuredColumnResizeResult } from '@/types';

/**
 * Column resizing for tables that don't carry explicit column widths.
 *
 * The table first renders at natural (auto) widths; once `enabled` and the
 * header row is present, each cell's rendered width is measured and locked in,
 * letting the table switch to a fixed layout where drag handles size columns
 * precisely. Measurement runs once per column count.
 */
export function useMeasuredColumnResize(
  colCount: number,
  enabled: boolean,
): UseMeasuredColumnResizeResult {
  const headerRowRef = useRef<HTMLTableRowElement | null>(null);
  const { widths, onResizeStart, setWidths } = useColumnResize([]);
  const measuredCountRef = useRef(-1);

  useLayoutEffect(() => {
    if (!enabled) return;
    if (measuredCountRef.current === colCount) return;
    const row = headerRowRef.current;
    if (!row) return;
    const cells = Array.from(row.children) as HTMLElement[];
    if (cells.length !== colCount) return;
    setWidths(cells.map((cell) => Math.round(cell.getBoundingClientRect().width)));
    measuredCountRef.current = colCount;
  }, [colCount, enabled, setWidths]);

  const measured = colCount > 0 && widths.length === colCount;
  const totalWidth = measured ? widths.reduce((sum, w) => sum + w, 0) : undefined;

  return { headerRowRef, widths, onResizeStart, measured, totalWidth };
}
