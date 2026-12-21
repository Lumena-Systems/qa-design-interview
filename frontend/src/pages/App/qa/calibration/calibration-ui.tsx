import { Check, X, CircleSlash } from 'lucide-react';

import { cn } from '@lumena/ui';
import type { JudgeVerdict } from '@shared/qa-judge-eval';

import { correctness, type Correctness } from './calibration-format';

const VERDICT_CLASS: Record<JudgeVerdict, string> = {
  pass: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  fail: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  indeterminate: 'bg-muted text-muted-foreground',
};

/** A verdict pill matching the existing golden-label card styling. `prefix`
 * labels whose verdict it is (e.g. "Judge:"). */
export function VerdictBadge({
  verdict,
  prefix,
}: {
  verdict: JudgeVerdict;
  prefix?: string;
}) {
  return (
    <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', VERDICT_CLASS[verdict])}>
      {prefix ? `${prefix} ` : ''}
      {verdict}
    </span>
  );
}

/** Correctness glyph: green ✓ on match, red ✗ on a definite mismatch, grey ⊘ on
 * indeterminate. Indeterminate is honest degradation ("no data source") and is
 * deliberately NOT styled as an error — never red, never an ✗. */
export function CorrectnessGlyph({ gold, judge }: { gold: JudgeVerdict; judge: JudgeVerdict }) {
  const c: Correctness = correctness(gold, judge);
  if (c === 'match') {
    return <Check className="size-4 text-green-600 dark:text-green-400" aria-label="judge matched gold" />;
  }
  if (c === 'mismatch') {
    return <X className="size-4 text-red-600 dark:text-red-400" aria-label="judge disagreed with gold" />;
  }
  return (
    <CircleSlash
      className="size-4 text-muted-foreground"
      aria-label="judge abstained (indeterminate — no data source)"
    />
  );
}

/** The red chip flagging the dangerous false-pass class on a row. */
export function FalsePassChip() {
  return (
    <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
      False pass
    </span>
  );
}
