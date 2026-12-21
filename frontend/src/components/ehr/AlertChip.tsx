import { AlertTriangle } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@lumena/ui';

/**
 * Tier-3 metadata rendering — the only pill in the design system. Reserved for
 * needs-action signals (SLA breach, denied claim, SOC bypass, QA attention):
 * soft tint fill (never an outline, which reads as a button) plus an icon so
 * the alert survives colorblindness. If it isn't asking a human to act, it
 * doesn't get a chip — use StatusGlyph or CategoryDot instead.
 */
export type AlertChipTone = 'red' | 'amber';

const TONE_CN: Record<AlertChipTone, string> = {
  red: 'bg-[#fef2f2] text-[#b91c1c]',
  amber: 'bg-[#fffbeb] text-[#92400e]',
};

export function AlertChip({
  label,
  tone = 'red',
  icon,
  title,
  className,
}: {
  label: string;
  tone?: AlertChipTone;
  icon?: ReactNode;
  title?: string;
  className?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
        TONE_CN[tone],
        className,
      )}
    >
      {icon ?? <AlertTriangle aria-hidden="true" className="size-3 shrink-0" />}
      {label}
    </span>
  );
}
