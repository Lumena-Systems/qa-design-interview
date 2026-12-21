import type { ReactNode } from 'react';

import { cn } from '@lumena/ui';

/**
 * First-class status filter chip — the QA Center pattern, shared by every
 * worklist console: a rounded toggle with glyph + count + label that sits in
 * its own row under the filters bar. Active chips fill with the status's soft
 * tint (`activeCn`, typically `statusBadgeTone(tone)`); inactive chips are
 * borderless muted text.
 */
export function StatusFilterChip({
  active,
  label,
  count,
  glyph,
  activeCn,
  onClick,
  title,
}: {
  active: boolean;
  label: string;
  count?: number | string;
  glyph?: ReactNode;
  /** Active-state classes — pass `statusBadgeTone(tone)`; omit for the neutral fill. */
  activeCn?: string;
  onClick: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      title={title}
      onClick={onClick}
      className={cn(
        'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors',
        active
          ? (activeCn ?? 'border-border bg-muted text-foreground')
          : 'border-transparent text-muted-foreground hover:bg-muted',
      )}
    >
      {glyph}
      {count !== undefined && (
        <span className={cn('font-medium tabular-nums', !active && 'text-foreground')}>
          {count}
        </span>
      )}
      {label}
    </button>
  );
}

/** Chip-bar row under the filters bar. */
export function StatusFilterChipRow({
  children,
  className,
  'aria-label': ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  'aria-label'?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'flex shrink-0 flex-wrap items-center gap-1.5 border-b border-border px-6 py-2',
        className,
      )}
    >
      {children}
    </div>
  );
}
