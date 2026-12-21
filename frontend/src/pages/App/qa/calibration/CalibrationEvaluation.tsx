import { PlayCircle, ShieldCheck, AlertTriangle, ChevronDown } from 'lucide-react';
import { useMemo, useState } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { Button, cn } from '@lumena/ui';
import {
  CALIBRATION_THRESHOLDS,
  isFalsePass,
  type JudgeEvalRunDto,
  type JudgeLabelDto,
  type JudgeVerdict,
} from '@shared/qa-judge-eval';

import {
  fetchCalibrationDetail,
  fetchCalibrationRunLabels,
  runCalibrationEval,
  promoteRubric,
} from '@/api';
import { ConfirmActionDialog } from '@/components/ConfirmActionDialog';

import {
  statusBadge,
  fmtPct,
  fmtCi,
  driftExplanation,
  gateChecklist,
  gateSummary,
  rowInTab,
  defaultLabelTab,
  LABEL_TABS,
  LABEL_TAB_META,
  type LabelTab,
  type Tone,
} from './calibration-format';
import { VerdictBadge, CorrectnessGlyph, FalsePassChip } from './calibration-ui';
import { CalibrationTrendCharts } from './CalibrationTrendCharts';
import { LabelDrillInSheet, type DrillInScope } from './LabelDrillInSheet';

const DEMO_ORG_ID = 'org-1'; // Client-side React Query cache-key discriminator only; the server derives the acting org from the session (single-tenant today).

const VERDICT_LABELS = ['pass', 'fail', 'indeterminate'] as const;

/** Which set of examples the list is showing: a named tab, or one exact
 * confusion-matrix cell (set by clicking a cell — the matrix is a navigator). */
type ExampleFilter =
  | { kind: 'tab'; tab: LabelTab }
  | { kind: 'cell'; gold: JudgeVerdict; judge: JudgeVerdict };

const BAND_TONE: Record<Tone, string> = {
  positive: 'border-green-300 bg-green-50 dark:border-green-900 dark:bg-green-950/20',
  warning: 'border-yellow-300 bg-yellow-50 dark:border-yellow-900 dark:bg-yellow-950/20',
  critical: 'border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/20',
  neutral: 'border-border/60 bg-muted/40',
};

const CHIP_TONE: Record<Tone, string> = {
  positive: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  warning: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  critical: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  neutral: 'bg-muted text-muted-foreground',
};

// --------------------------------------------------------------------------- //
// Verdict band — the decision, on top, separated from the supporting evidence.
// Holds the one safety-critical number (false-pass) and the drift sentence.
// --------------------------------------------------------------------------- //

function VerdictBand({
  run,
  drift,
  graduated,
}: {
  run: JudgeEvalRunDto;
  drift: string | null;
  graduated: boolean;
}) {
  const badge = statusBadge(run.status);
  const tone: Tone = graduated ? 'positive' : badge.tone;
  const s = gateSummary(run);
  const headline = graduated
    ? 'Graduated for this agency — soft-gates with a reason, never hard-blocks.'
    : s.eligible
      ? `Meets all ${s.total} gates — eligible to promote.`
      : `${s.passed} of ${s.total} gates pass${s.blocker ? ` · ${s.blocker.replace(/^Blocked:\s*/, '')}` : '.'}`;

  return (
    <div className={`rounded-lg border px-4 py-3 ${BAND_TONE[tone]}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${CHIP_TONE[tone]}`}
            >
              {run.driftFlag && (
                <span className="inline-block size-1.5 rounded-full bg-red-500" aria-label="drift detected" />
              )}
              {graduated ? 'Graduated' : badge.label}
            </span>
            <p className="text-sm font-medium text-foreground">{headline}</p>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {run.judgeModel} · {run.nLabels} labels · ran {new Date(run.runAt).toLocaleDateString()}
          </p>
          {drift && (
            <p className="mt-1.5 flex items-start gap-1.5 text-xs text-red-700 dark:text-red-400">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              <span>
                <span className="font-semibold">Drift.</span> {drift}
              </span>
            </p>
          )}
        </div>
        {run.falsePassCount > 0 && (
          <div className="shrink-0 text-right">
            <div className="text-3xl font-bold tabular-nums text-red-600">{run.falsePassCount}</div>
            <div className="text-[10px] font-medium uppercase tracking-wide text-red-600/80">
              false-pass · gate needs 0
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// --------------------------------------------------------------------------- //
// Confusion matrix — every off-diagonal cell is a button that navigates into
// the Examples tab filtered to exactly that cell.
// --------------------------------------------------------------------------- //

function ConfusionMatrix({
  confusion,
  onPickCell,
}: {
  confusion: JudgeEvalRunDto['confusion'];
  onPickCell: (gold: JudgeVerdict, judge: JudgeVerdict) => void;
}) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold text-foreground">Confusion matrix (gold × judge)</h3>
      <table className="text-xs">
        <thead>
          <tr>
            <th className="pr-3 text-left font-medium text-muted-foreground">Gold ↓ / Judge →</th>
            {VERDICT_LABELS.map((j) => (
              <th key={j} className="px-3 py-1 font-medium text-muted-foreground">
                {j}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/40">
          {VERDICT_LABELS.map((g) => (
            <tr key={g}>
              <td className="pr-3 py-1 font-medium text-muted-foreground">{g}</td>
              {VERDICT_LABELS.map((j) => {
                const count = (confusion[g] as Record<string, number>)[j] ?? 0;
                const isDiag = g === j;
                const isFp = isFalsePass({ gold: g, judge: j });
                const base = isFp && count > 0
                  ? 'font-semibold text-red-600'
                  : isDiag
                    ? 'font-medium text-foreground'
                    : 'text-muted-foreground';
                if (isDiag) {
                  return (
                    <td key={j} className={`px-3 py-1 text-center ${base}`}>
                      {count}
                    </td>
                  );
                }
                return (
                  <td key={j} className="p-0 text-center">
                    <button
                      type="button"
                      onClick={() => onPickCell(g, j)}
                      className={`flex w-full items-center justify-center gap-1 rounded px-3 py-1 transition-colors hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${base} ${isFp && count > 0 ? 'hover:bg-red-50 dark:hover:bg-red-950/30' : ''}`}
                      aria-label={`View ${count} labels where gold is ${g} and judge said ${j}`}
                    >
                      {count}
                      {isFp && count > 0 && (
                        <span className="text-[10px] font-medium text-red-600">view {count}</span>
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-[11px] text-muted-foreground">
        Click any off-diagonal cell to list the golden charts behind it.
      </p>
    </div>
  );
}

// --------------------------------------------------------------------------- //
// Agreement hero — the primary metric, with a CI bar anchored at the gate floor.
// --------------------------------------------------------------------------- //

function AgreementHero({ run }: { run: JudgeEvalRunDto }) {
  const floor = CALIBRATION_THRESHOLDS.agreementWilsonLoFloor;
  const lo = run.agreementWilsonLo;
  const hi = run.agreementWilsonHi;
  const rate = run.agreementRate;
  const pct = (x: number) => `${Math.max(0, Math.min(1, x)) * 100}%`;

  return (
    <div className="rounded-lg border border-border/60 bg-card p-4">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-foreground">Agreement</h3>
        <span className="text-[11px] text-muted-foreground">primary metric</span>
      </div>
      <div className="mt-1 text-3xl font-bold tabular-nums text-foreground">{fmtPct(rate)}</div>
      <div className="text-[11px] text-muted-foreground">
        95% CI {fmtCi(lo, hi)} · floor {fmtPct(floor)}
      </div>
      <div className="relative mt-3 h-2 w-full rounded bg-muted" role="img" aria-label={`agreement ${fmtPct(rate)} with CI ${fmtCi(lo, hi)}, floor ${fmtPct(floor)}`}>
        {/* Wilson CI band. */}
        <div
          className="absolute top-0 h-2 rounded bg-accent/40"
          style={{ left: pct(lo), width: pct(Math.max(0, hi - lo)) }}
        />
        {/* Point estimate tick. */}
        <div className="absolute -top-0.5 h-3 w-0.5 bg-foreground" style={{ left: pct(rate) }} />
        {/* Dashed floor marker. */}
        <div className="absolute -top-1 h-4 border-l border-dashed border-red-500" style={{ left: pct(floor) }} />
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
        <span>0%</span>
        <span>100%</span>
      </div>
    </div>
  );
}

// --------------------------------------------------------------------------- //
// Secondary metrics — collapsed by default. Nothing here repeats a gate row or
// the agreement hero, so each number lives in exactly one place.
// --------------------------------------------------------------------------- //

function ProvenanceBar({ counts }: { counts: Record<string, number> }) {
  const golden = counts['golden'] ?? 0;
  const override = counts['override'] ?? 0;
  const confirm = counts['confirm'] ?? 0;
  const total = golden + override + confirm;
  if (total === 0) return <span className="font-medium text-foreground">0</span>;
  const seg = (n: number, cls: string, label: string) =>
    n > 0 ? (
      <span className={`${cls} h-2`} style={{ width: `${(n / total) * 100}%` }} title={`${label}: ${n}`} />
    ) : null;
  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className="font-medium text-foreground">{total}</span>
        <span className="text-[10px] text-muted-foreground">
          {golden} golden · {override} override · {confirm} confirm
        </span>
      </div>
      <div className="mt-1 flex h-2 w-full max-w-[160px] overflow-hidden rounded bg-muted">
        {seg(golden, 'bg-green-500', 'golden')}
        {seg(override, 'bg-amber-500', 'override')}
        {seg(confirm, 'bg-blue-500', 'confirm')}
      </div>
    </div>
  );
}

function MoreMetrics({ run, counts }: { run: JudgeEvalRunDto; counts: Record<string, number> }) {
  const [open, setOpen] = useState(false);
  const rows: Array<{ label: string; value: string; note?: string }> = [
    {
      label: 'Brier score',
      value: run.brierScore != null ? run.brierScore.toFixed(3) : '—',
      note: 'Lower is better (0 = perfect)',
    },
    { label: 'Fail recall', value: fmtPct(run.failRecall) },
    { label: 'Coverage', value: fmtPct(run.coverageRate) },
    { label: 'False-pass rate', value: fmtPct(run.falsePassRate) },
    { label: 'Definite gold', value: String(run.nDefiniteGold) },
    { label: 'Abstain', value: String(run.nAbstain) },
  ];

  return (
    <div className="rounded-lg border border-border/60 bg-card">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-foreground"
      >
        <span>More metrics ({rows.length})</span>
        <ChevronDown className={cn('size-4 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-border/40 px-4 py-3 text-sm sm:grid-cols-3">
          {rows.map((r) => (
            <div key={r.label}>
              <dt className="text-xs text-muted-foreground">{r.label}</dt>
              <dd className="font-medium text-foreground">{r.value}</dd>
              {r.note && <p className="text-[11px] text-muted-foreground">{r.note}</p>}
            </div>
          ))}
          <div>
            <dt className="text-xs text-muted-foreground">Labels (n) by source</dt>
            <dd>
              <ProvenanceBar counts={counts} />
            </dd>
          </div>
        </dl>
      )}
    </div>
  );
}

// --------------------------------------------------------------------------- //
// Gating card — the gate evidence (one row per threshold) + the promote action.
// The blocked sentence lives in the verdict band, so this card only renders the
// CTA when there is an action to take (promote / already graduated).
// --------------------------------------------------------------------------- //

function GatingCard({
  run,
  checkId,
  rubricVersion,
  gatePolicy,
}: {
  run: JudgeEvalRunDto;
  checkId: string;
  rubricVersion: number;
  gatePolicy: string | undefined;
}) {
  const qc = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const rows = gateChecklist(run);
  const eligible = run.status === 'eligible';
  const alreadyGraduated = gatePolicy === 'override_with_reason';

  const promote = useMutation({
    mutationFn: () => promoteRubric(checkId, rubricVersion),
    onSuccess: () => {
      setConfirmOpen(false);
      void qc.invalidateQueries({ queryKey: ['qa', 'calibration'] });
    },
  });

  return (
    <div className="rounded-lg border border-border/60 bg-card p-4">
      <div className="mb-3 flex items-center gap-2">
        <ShieldCheck className="size-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-foreground">Gates</h3>
      </div>
      <ul className="flex flex-col gap-1.5">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center gap-2 text-xs">
            {r.advisory ? (
              <span className="inline-block size-3.5 text-center text-muted-foreground" aria-hidden>
                •
              </span>
            ) : r.pass ? (
              <span className="text-green-600 dark:text-green-400" aria-label="pass">✓</span>
            ) : (
              <span className="text-red-600 dark:text-red-400" aria-label="fail">✗</span>
            )}
            <span className="text-muted-foreground">{r.label}</span>
            <span className="ml-auto font-medium text-foreground">{r.actual}</span>
            <span className="w-28 text-right text-muted-foreground">{r.required}</span>
          </li>
        ))}
      </ul>

      {(alreadyGraduated || eligible) && (
        <div className="mt-4 border-t border-border/40 pt-3">
          {alreadyGraduated ? (
            <p className="flex items-start gap-1.5 text-xs font-medium text-green-700 dark:text-green-400">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
              Graduated for this agency (override_with_reason). This judge can flag a chart with a
              reason but never hard-blocks it.
            </p>
          ) : (
            <Button size="sm" onClick={() => setConfirmOpen(true)} disabled={promote.isPending}>
              <ShieldCheck className="size-3.5" />
              Promote judge to production
            </Button>
          )}
        </div>
      )}

      <ConfirmActionDialog
        open={confirmOpen}
        title="Promote judge to production"
        description="This grants the judge a soft gate for this agency only."
        confirmLabel={promote.isPending ? 'Promoting…' : 'Promote (override_with_reason)'}
        busy={promote.isPending}
        onConfirm={() => promote.mutate()}
        onCancel={() => setConfirmOpen(false)}
      >
        <div className="rounded-md border border-border/60 bg-muted/40 p-3 text-xs text-muted-foreground">
          <p className="font-medium text-foreground">
            This judge can <span className="underline">override_with_reason</span> but never
            hard-blocks a chart.
          </p>
          <p className="mt-1">
            Observed false-pass count:{' '}
            <span className="font-semibold text-foreground">{run.falsePassCount}</span> (gate
            requires 0). Agreement {fmtPct(run.agreementRate)}, κ {run.cohenKappa.toFixed(2)}.
          </p>
        </div>
      </ConfirmActionDialog>
    </div>
  );
}

// --------------------------------------------------------------------------- //
// Examples panel — compact rows (one line each), filtered by the chip bar or by
// a confusion-cell pick. A row click opens the single-label drill-in drawer.
// --------------------------------------------------------------------------- //

interface ScoredRow {
  label: JudgeLabelDto;
  gold: JudgeVerdict;
  judge: JudgeVerdict;
  scoredThisRun: boolean;
}

function ExamplesPanel({
  labels,
  judgeByLabelId,
  filter,
  onFilterChange,
  onPickLabel,
}: {
  labels: JudgeLabelDto[];
  judgeByLabelId: Map<string, JudgeVerdict>;
  filter: ExampleFilter | null;
  onFilterChange: (next: ExampleFilter | null) => void;
  onPickLabel: (labelId: string) => void;
}) {
  const scored: ScoredRow[] = useMemo(
    () =>
      labels.map((l) => ({
        label: l,
        gold: l.goldVerdict,
        // 'indeterminate' when the run never scored this label — honest
        // degradation surfaced via the grey glyph, never an error.
        judge: judgeByLabelId.get(l.id) ?? ('indeterminate' as JudgeVerdict),
        scoredThisRun: judgeByLabelId.has(l.id),
      })),
    [labels, judgeByLabelId],
  );

  const counts = useMemo(() => {
    const c = {} as Record<LabelTab, number>;
    for (const t of LABEL_TABS) c[t] = scored.filter((r) => rowInTab(r, t)).length;
    return c;
  }, [scored]);

  const effective: ExampleFilter = filter ?? { kind: 'tab', tab: defaultLabelTab(scored) };
  const visible =
    effective.kind === 'cell'
      ? scored.filter((r) => r.gold === effective.gold && r.judge === effective.judge)
      : scored.filter((r) => rowInTab(r, effective.tab));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {LABEL_TABS.map((t) => {
          const active = effective.kind === 'tab' && t === effective.tab;
          const danger = t === 'falsePass' && counts[t] > 0;
          return (
            <button
              key={t}
              type="button"
              onClick={() => onFilterChange({ kind: 'tab', tab: t })}
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
                active
                  ? danger
                    ? 'bg-red-600 text-white'
                    : 'bg-accent text-accent-foreground'
                  : danger
                    ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30'
                    : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              {LABEL_TAB_META[t].label} ({counts[t]})
            </button>
          );
        })}
        {effective.kind === 'cell' && (
          <button
            type="button"
            onClick={() => onFilterChange(null)}
            className="inline-flex items-center gap-1 rounded-full border border-accent/60 bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-foreground hover:bg-accent/20"
            aria-label="Clear confusion-cell filter"
          >
            Gold {effective.gold} → Judge {effective.judge} ({visible.length})
            <span aria-hidden className="text-muted-foreground">✕</span>
          </button>
        )}
      </div>

      {labels.length === 0 ? (
        <p className="text-sm text-muted-foreground">No golden labels seeded yet.</p>
      ) : visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">No labels in this view.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {visible.map(({ label: l, gold, judge, scoredThisRun }) => (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => onPickLabel(l.id)}
                className="flex w-full items-center gap-2 rounded-md border border-border/60 bg-card px-3 py-2 text-left text-xs transition-colors hover:bg-muted/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <CorrectnessGlyph gold={gold} judge={judge} />
                <VerdictBadge verdict={gold} prefix="Gold:" />
                {scoredThisRun ? (
                  <VerdictBadge verdict={judge} prefix="Judge:" />
                ) : (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                    not scored
                  </span>
                )}
                {isFalsePass({ gold, judge }) && <FalsePassChip />}
                <span className="min-w-0 flex-1 truncate text-muted-foreground">{l.contextText}</span>
                <span className="shrink-0 text-[11px] text-muted-foreground">{l.source}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// --------------------------------------------------------------------------- //
// Page
// --------------------------------------------------------------------------- //

type DetailView = 'overview' | 'examples';

/** The calibration evaluation for one check — the body of the detail view's
 * Evaluation tab. Renders without page chrome (its host supplies the title and
 * scroll container); its own toolbar carries Run eval + the false-pass spotlight. */
export function CalibrationEvaluation({ checkId }: { checkId: string }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['qa', 'calibration', checkId],
    queryFn: () => fetchCalibrationDetail(checkId),
    enabled: !!checkId,
  });

  // The effective per-agency gate policy lives on the list payload; read it from
  // cache to show whether this judge is already graduated for this org.
  const list = qc.getQueryData<{ rubrics: Array<{ checkId: string; gatePolicy: string }> }>([
    'qa',
    'calibration',
    DEMO_ORG_ID,
  ]);
  const gatePolicy = list?.rubrics.find((r) => r.checkId === checkId)?.gatePolicy;
  const graduated = gatePolicy === 'override_with_reason';

  const runEval = useMutation({
    mutationFn: () => runCalibrationEval(checkId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['qa', 'calibration', checkId] }),
  });

  const [view, setView] = useState<DetailView>('overview');
  const [exFilter, setExFilter] = useState<ExampleFilter | null>(null);
  const [drill, setDrill] = useState<DrillInScope | null>(null);

  const runs = data?.runs ?? [];
  const latestRun = runs.length > 0 ? (runs[runs.length - 1] ?? null) : null;
  const priorRun = runs.length > 1 ? (runs[runs.length - 2] ?? null) : null;
  const drift = latestRun ? driftExplanation(latestRun, priorRun) : null;

  // Per-label judge verdicts for the latest run, joined for the correctness
  // overlay on the examples list (and reused by the drill-in via the same key).
  const runLabelsQuery = useQuery({
    queryKey: ['qa', 'calibration', checkId, 'run-labels', latestRun?.id ?? null],
    queryFn: () => fetchCalibrationRunLabels(checkId, latestRun!.id),
    enabled: !!latestRun,
  });
  const judgeByLabelId = useMemo(() => {
    const m = new Map<string, JudgeVerdict>();
    for (const r of runLabelsQuery.data?.labels ?? []) m.set(r.labelId, r.judge);
    return m;
  }, [runLabelsQuery.data]);

  const fpCount = latestRun?.falsePassCount ?? 0;
  const labels = data?.labels ?? [];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-end gap-2">
        {latestRun && fpCount > 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setDrill({ kind: 'falsePass' })}
            className="border-red-300 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            <AlertTriangle className="size-3.5" />
            False-pass spotlight ({fpCount})
          </Button>
        )}
        <Button size="sm" variant="outline" onClick={() => runEval.mutate()} disabled={runEval.isPending}>
          <PlayCircle className="size-3.5" />
          {runEval.isPending ? 'Running…' : 'Run eval'}
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading calibration…</p>
      ) : !data ? (
        <p className="text-sm text-muted-foreground">No calibration data for this check.</p>
      ) : (
        <div className="flex flex-col gap-5">
          {latestRun && <VerdictBand run={latestRun} drift={drift} graduated={graduated} />}

          {/* Overview / Examples sub-tabs */}
          <div className="flex gap-1 border-b border-border/60">
            {(['overview', 'examples'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={cn(
                  '-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors',
                  view === v
                    ? 'border-accent text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {v === 'overview' ? 'Overview' : `Examples (${labels.length})`}
              </button>
            ))}
          </div>

          {view === 'overview' ? (
            latestRun ? (
              <div className="flex flex-col gap-6">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <GatingCard
                    run={latestRun}
                    checkId={checkId}
                    rubricVersion={data.rubricVersion}
                    gatePolicy={gatePolicy}
                  />
                  <div className="flex flex-col gap-4">
                    <AgreementHero run={latestRun} />
                    <MoreMetrics run={latestRun} counts={data.counts ?? {}} />
                  </div>
                </div>

                <ConfusionMatrix
                  confusion={latestRun.confusion}
                  onPickCell={(gold, judge) => {
                    setExFilter({ kind: 'cell', gold, judge });
                    setView('examples');
                  }}
                />

                <CalibrationTrendCharts runs={runs} />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No eval runs yet for this rubric.</p>
            )
          ) : (
            <ExamplesPanel
              labels={labels}
              judgeByLabelId={judgeByLabelId}
              filter={exFilter}
              onFilterChange={setExFilter}
              onPickLabel={(labelId) => setDrill({ kind: 'label', labelId })}
            />
          )}
        </div>
      )}

      <LabelDrillInSheet
        checkId={checkId}
        runId={latestRun?.id ?? null}
        scope={drill}
        fallbackLabels={labels}
        onClose={() => setDrill(null)}
      />
    </div>
  );
}
