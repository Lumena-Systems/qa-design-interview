import { useCallback, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';

import type { UseColumnResizeResult } from '@/types';

const MIN_COLUMN_WIDTH = 60;

export function useColumnResize(initialWidths: number[]): UseColumnResizeResult {
  const widthsRef = useRef([...initialWidths]);
  const [widths, setWidthsState] = useState([...initialWidths]);

  const setWidths = useCallback((next: number[]) => {
    widthsRef.current = [...next];
    setWidthsState([...next]);
  }, []);

  const onResizeStart = useCallback(
    (colIndex: number) => (e: ReactMouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startWidth = widthsRef.current[colIndex];

      const handleMouseMove = (ev: MouseEvent) => {
        const newWidth = Math.max(MIN_COLUMN_WIDTH, startWidth + ev.clientX - startX);
        const next = [...widthsRef.current];
        next[colIndex] = newWidth;
        widthsRef.current = next;
        setWidthsState(next);
      };

      const handleMouseUp = () => {
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };

      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    },
    [],
  );

  return { widths, onResizeStart, setWidths };
}
