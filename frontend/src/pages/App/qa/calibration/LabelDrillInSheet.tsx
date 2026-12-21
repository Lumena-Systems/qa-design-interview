import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldAlert } from 'lucide-react';

import { Button, Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@lumena/ui';
import {
  isFalsePass,
  JUDGE_VERDICT_VALUES,
  type JudgeLabelDto,
  type JudgeVerdict,
  type ScoredLabelDetail,
} from '@shared/qa-judge-eval';

import { correctGoldenLabel, fetchCalibrationRunLabels } from '@/api';

import { VerdictBadge, CorrectnessGlyph, FalsePassChip } from './calibration-ui';

/** What the panel is scoped to: a single confusion-matrix cell coordinate, the
 * standing false-pass cohort (the fail→pass spotlight), or one specific golden
 * label (a row click in the Examples list). */
export type DrillInScope =
  | { kind: 'cell'; gold: JudgeVerdict; judge: JudgeVerdict }
  | { kind: 'falsePass' }
  | { kind: 'label'; labelId: string };

function scopeTitle(scope: DrillInScope): string {
  if (scope.kind === 'falsePass') return 'False-pass spotlight';
  if (scope.kind === 'label') return 'Golden chart';
  return `Gold ${scope.gold} → Judge ${scope.judge}`;
}

function matchesScope(row: ScoredLabelDetail, scope: DrillInScope): boolean {
  if (scope.kind === 'falsePass') return isFalsePass(row);
  if (scope.kind === 'label') return row.labelId === scope.labelId;
  return row.gold === scope.gold && row.judge === scope.judge;
}

/** Synthesize a detail row from the golden label itself when the current run did
 * not score it (judge → indeterminate, honest degradation). Lets a row click
 * open the full context + audited correction even for an unscored label. */
function fallbackRow(l: JudgeLabelDto): ScoredLabelDetail {
  return {
    labelId: l.id,
    gold: l.goldVerdict,
    judge: 'indeterminate',
    contextText: l.contextText,
    source: l.source,
    secondGoldVerdict: l.secondGoldVerdict,
  };
}

interface Props {
  checkId: string;
  runId: string | null;
  scope: DrillInScope | null;
  /** Golden labels for this rubric — used to render a single-label drill-in even
   * when the current run never scored that label. */
  fallbackLabels?: JudgeLabelDto[];
  onClose: () => void;
}

const MIN_CORRECTION_REASON = 4;

/**
 * Inline "Override gold + reason" form for ONE golden label. The blind golden
 * set is the judge's certification anchor — a correction is deliberate and
 * traceable: a verdict + a required reason are POSTed to the audited correct
 * endpoint, and the calibration queries are invalidated on success so the
 * detail page reflects the new gold immediately.
 */
function GoldCorrectionForm({
  checkId,
  labelId,
  currentGold,
  onDone,
}: {
  checkId: string;
  labelId: string;
  currentGold: JudgeVerdict;
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const [verdict, setVerdict] = useState<JudgeVerdict>(currentGold);
  const [reason, setReason] = useState('');

  const correct = useMutation({
    mutationFn: () => correctGoldenLabel(checkId, labelId, verdict, reason.trim()),
    onSuccess: () => {
      // Refresh the rubric detail + every run-labels view so the corrected gold
      // (and the recomputed correctness overlay) shows immediately.
      void qc.invalidateQueries({ queryKey: ['qa', 'calibration', checkId] });
      onDone();
    },
  });

  const canSubmit = reason.trim().length >= MIN_CORRECTION_REASON && !correct.isPending;

  return (
    <div className="mt-2 flex flex-col gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 dark:border-amber-900 dark:bg-amber-950/20">
      <p className="text-[11px] text-amber-900 dark:text-amber-300">
        Correcting the blind golden verdict is audited. Choose the corrected gold and a reason.
      </p>
      <div className="flex flex-wrap gap-1">
        {JUDGE_VERDICT_VALUES.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={verdict === v}
            onClick={() => setVerdict(v)}
            className={`rounded-full border px-2 py-0.5 text-[11px] transition-colors ${
              verdict === v
                ? 'border-amber-600 bg-amber-600 text-white'
                : 'border-border/60 text-muted-foreground hover:bg-muted'
            }`}
          >
            {v}
          </button>
        ))}
      </div>
      <textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        rows={2}
        aria-label="Correction reason"
        placeholder="Why is the gold verdict being corrected? (recorded in the audit log)"
        className="rounded-md border border-border/60 bg-background px-2 py-1.5 text-[11px]"
      />
      {correct.isError && (
        <p className="text-[11px] text-destructive">
          {correct.error instanceof Error ? correct.error.message : 'Could not save the correction.'}
        </p>
      )}
      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={onDone}>
          Cancel
        </Button>
        <Button size="sm" className="h-7 text-xs" disabled={!canSubmit} loading={correct.isPending} onClick={() => correct.mutate()}>
          Save correction
        </Button>
      </div>
    </div>
  );
}

/** Right side-panel listing the golden labels in one confusion cell (or the
 * false-pass cohort) for a run — each with its context, gold + judge verdicts, a
 * correctness glyph, a source tag, and a red False-pass chip on the dangerous
 * class. Data fetched on demand from the per-run labels endpoint. */
export function LabelDrillInSheet({ checkId, runId, scope, fallbackLabels = [], onClose }: Props) {
  // A single-label scope can open without a run (labels exist independently);
  // cell / cohort scopes need a run to have scored outcomes to group.
  const open = scope != null && (runId != null || scope.kind === 'label');
  const [correctingId, setCorrectingId] = useState<string | null>(null);
  const { data, isLoading, isError } = useQuery({
    queryKey: ['qa', 'calibration', checkId, 'run-labels', runId],
    queryFn: () => fetchCalibrationRunLabels(checkId, runId as string),
    enabled: open && runId != null,
  });

  const scored = (data?.labels ?? []).filter((r) => (scope ? matchesScope(r, scope) : false));
  // For a single label the run didn't score, fall back to the golden label itself
  // so the panel still shows context + the audited correction affordance.
  const rows =
    scored.length === 0 && scope?.kind === 'label'
      ? fallbackLabels.filter((l) => l.id === scope.labelId).map(fallbackRow)
      : scored;
  const isFpScope = scope?.kind === 'falsePass';
  const isLabelScope = scope?.kind === 'label';

  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <SheetContent side="right" className="w-[440px] sm:max-w-[440px]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            {scope ? scopeTitle(scope) : ''}
            {isFpScope && <FalsePassChip />}
          </SheetTitle>
          <SheetDescription>
            {isFpScope
              ? 'Golden charts the judge wrongly cleared (gold = fail, judge = pass) — the dangerous error class.'
              : isLabelScope
                ? 'One golden chart — its context, the gold truth, the judge call this run, and the audited correction.'
                : 'Golden labels in this confusion cell for the selected run.'}
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading labels…</p>
          ) : isError ? (
            <p className="text-sm text-muted-foreground">
              Per-example data unavailable for this run.
            </p>
          ) : rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {isFpScope
                ? 'No false-passes in this run.'
                : isLabelScope
                  ? 'This chart is unavailable.'
                  : 'No labels in this cell.'}
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {rows.map((r) => {
                const isGolden = r.source === 'golden';
                const correcting = correctingId === r.labelId;
                return (
                  <li
                    key={r.labelId}
                    className="rounded-md border border-border/60 bg-card px-3 py-2 text-xs"
                  >
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <CorrectnessGlyph gold={r.gold} judge={r.judge} />
                      <VerdictBadge verdict={r.gold} prefix="Gold:" />
                      <VerdictBadge verdict={r.judge} prefix="Judge:" />
                      {isFalsePass(r) && <FalsePassChip />}
                      <span className="ml-auto text-[11px] text-muted-foreground">{r.source}</span>
                    </div>
                    <p className="text-muted-foreground">{r.contextText || '(context unavailable)'}</p>
                    {/* Audited golden-set correction — golden labels only. */}
                    {isGolden && !correcting && (
                      <div className="mt-1.5 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setCorrectingId(r.labelId)}
                          className="inline-flex items-center gap-1 rounded-md border border-border/60 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <ShieldAlert className="size-3" />
                          Override gold + reason
                        </button>
                      </div>
                    )}
                    {isGolden && correcting && (
                      <GoldCorrectionForm
                        checkId={checkId}
                        labelId={r.labelId}
                        currentGold={r.gold}
                        onDone={() => setCorrectingId(null)}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
