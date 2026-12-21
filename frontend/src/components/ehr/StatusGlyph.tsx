import { RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@lumena/ui';

import { STATUS_TONE_HEX, type StatusToneColor } from '@/utils/status-tone';

/**
 * Linear-style lifecycle glyphs: a 14px circular dial whose fill encodes
 * progress (open → quarter → half → three-quarter → complete) plus modifier
 * shapes (paused, returned, canceled). Shape carries the state so status reads
 * without relying on color alone; color is passed per call site because status
 * hues (amber/green/orange/blue) sit outside the curated theme palette.
 */
export type StatusGlyphVariant =
  | 'open'
  | 'quarter'
  | 'half'
  | 'threeQuarter'
  | 'complete'
  | 'paused'
  | 'returned'
  | 'canceled';

const WEDGE_PATH: Partial<Record<StatusGlyphVariant, string>> = {
  quarter: 'M7 7 L7 2.5 A4.5 4.5 0 0 1 11.5 7 Z',
  half: 'M7 7 V2.5 A4.5 4.5 0 0 1 7 11.5 Z',
  threeQuarter: 'M7 7 L7 2.5 A4.5 4.5 0 1 1 2.5 7 Z',
};

export function StatusGlyph({
  variant,
  color,
  className,
}: {
  variant: StatusGlyphVariant;
  color: string;
  className?: string;
}) {
  if (variant === 'returned') {
    return (
      <RotateCcw
        aria-hidden="true"
        className={cn('size-3.5 shrink-0', className)}
        color={color}
        strokeWidth={2.4}
      />
    );
  }

  if (variant === 'complete') {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        aria-hidden="true"
        className={cn('shrink-0', className)}
      >
        <circle cx="7" cy="7" r="6.2" fill={color} />
        <path
          d="M4.2 7.2 L6.2 9.2 L9.8 5.2"
          fill="none"
          stroke="#fff"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <circle cx="7" cy="7" r="5.5" fill="none" stroke={color} strokeWidth="1.8" />
      {WEDGE_PATH[variant] && <path d={WEDGE_PATH[variant]} fill={color} />}
      {variant === 'paused' && (
        <path
          d="M5.7 4.8 V9.2 M8.3 4.8 V9.2"
          fill="none"
          stroke={color}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}
      {variant === 'canceled' && (
        <path
          d="M5.2 5.2 L8.8 8.8 M8.8 5.2 L5.2 8.8"
          fill="none"
          stroke={color}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/** Filter-menu row icon — same lifecycle dial as chips and table StatusIndicator. */
export function statusGlyphFilterIcon(
  variant: StatusGlyphVariant,
  tone: StatusToneColor,
): ReactNode {
  return <StatusGlyph variant={variant} color={STATUS_TONE_HEX[tone]} />;
}

export function statusGlyphFilterIconWithColor(
  variant: StatusGlyphVariant,
  color: string,
): ReactNode {
  return <StatusGlyph variant={variant} color={color} />;
}
