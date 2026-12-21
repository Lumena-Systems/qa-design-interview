import {
  CALIBRATION_THRESHOLDS,
  isFalsePass,
  type CalibrationStatus,
  type JudgeEvalRunDto,
  type JudgeVerdict,
} from '@shared/qa-judge-eval';

export type Tone = 'positive' | 'warning' | 'critical' | 'neutral';

export function statusBadge(s: CalibrationStatus): { label: string; tone: Tone } {
  switch (s) {
    case 'eligible': return { label: 'Eligible', tone: 'positive' };
    case 'candidate': return { label: 'Candidate', tone: 'warning' };
    case 'regressed': return { label: 'Regressed', tone: 'critical' };
    default: return { label: 'Advisory', tone: 'neutral' };
  }
}

export const fmtPct = (x: number): string => `${(x * 100).toFixed(1)}%`;
export const fmtCi = (lo: number, hi: number): string => `[${fmtPct(lo)}, ${fmtPct(hi)}]`;

// --------------------------------------------------------------------------- //
// Drift explanation
// --------------------------------------------------------------------------- //

/** Pick the single most decision-relevant metric that moved between two runs and
 * render it as a plain-language sentence, inlining the driftAlpha gate so a reader
 * who has never heard of McNemar can act. False-pass is always preferred as the
 * dominant signal when it changed (the dangerous class); otherwise the largest
 * relative move of agreement / κ wins. Returns null when nothing meaningful moved
 * or there is no prior run to diff against. */
export function driftExplanation(
  latest: JudgeEvalRunDto,
  prior: JudgeEvalRunDto | null,
): string | null {
  if (!prior) return null;
  const alpha = CALIBRATION_THRESHOLDS.driftAlpha;
  const when = new Date(prior.runAt).toLocaleDateString();
  const pPhrase =
    latest.mcnemarP != null
      ? `McNemar p=${latest.mcnemarP.toFixed(3)} ${latest.mcnemarP < alpha ? '<' : '≥'} ${alpha} alpha`
      : `drift alpha ${alpha}`;

  // 1) False-pass is the dangerous class — name it first whenever it moved at all.
  if (latest.falsePassCount !== prior.falsePassCount) {
    const dir = latest.falsePassCount > prior.falsePassCount ? 'rose' : 'fell';
    return `False-pass ${dir} ${prior.falsePassCount} → ${latest.falsePassCount} vs run of ${when} (${pPhrase}).`;
  }

  // 2) Otherwise the metric with the largest absolute move (agreement vs κ).
  const dAgr = latest.agreementRate - prior.agreementRate;
  const dKappa = latest.cohenKappa - prior.cohenKappa;
  if (Math.abs(dAgr) < 1e-9 && Math.abs(dKappa) < 1e-9) return null;
  if (Math.abs(dAgr) >= Math.abs(dKappa)) {
    const dir = dAgr < 0 ? 'fell' : 'rose';
    return `Agreement ${dir} ${fmtPct(prior.agreementRate)} → ${fmtPct(latest.agreementRate)} vs run of ${when} (${pPhrase}).`;
  }
  const dir = dKappa < 0 ? 'fell' : 'rose';
  return `Cohen's κ ${dir} ${prior.cohenKappa.toFixed(2)} → ${latest.cohenKappa.toFixed(2)} vs run of ${when} (${pPhrase}).`;
}

// --------------------------------------------------------------------------- //
// Inline-SVG sparkline / trend geometry (no chart dep)
// --------------------------------------------------------------------------- //

/** Map a numeric series to an SVG polyline `points` string within a w×h box.
 * y is inverted (SVG origin top-left) so a rising series rises visually. A flat
 * or single-point series pins to the vertical midline. `domain` lets callers fix
 * the y-range (e.g. κ on 0..1) so multiple sparklines share a scale; omit it to
 * auto-fit. Returns '' for an empty series so the caller can skip rendering. */
export function sparklinePoints(
  values: number[],
  width: number,
  height: number,
  domain?: { min: number; max: number },
): string {
  if (values.length === 0) return '';
  const pad = 1; // keep the stroke inside the viewBox
  const min = domain ? domain.min : Math.min(...values);
  const max = domain ? domain.max : Math.max(...values);
  const span = max - min;
  const innerH = height - pad * 2;
  const innerW = width - pad * 2;
  if (values.length === 1) {
    const y = pad + innerH / 2;
    return `${pad},${y.toFixed(2)} ${(pad + innerW).toFixed(2)},${y.toFixed(2)}`;
  }
  return values
    .map((v, i) => {
      const x = pad + (i / (values.length - 1)) * innerW;
      const ratio = span === 0 ? 0.5 : (v - min) / span;
      const y = pad + (1 - ratio) * innerH;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');
}

/** A single point's (x,y) in a w×h box for a given series — used to drop drift
 * dots / CI bands onto the same geometry as {@link sparklinePoints}. */
export function seriesPoint(
  index: number,
  count: number,
  value: number,
  width: number,
  height: number,
  domain: { min: number; max: number },
): { x: number; y: number } {
  const pad = 1;
  const innerH = height - pad * 2;
  const innerW = width - pad * 2;
  const x = count <= 1 ? pad + innerW / 2 : pad + (index / (count - 1)) * innerW;
  const span = domain.max - domain.min;
  const ratio = span === 0 ? 0.5 : (value - domain.min) / span;
  const y = pad + (1 - ratio) * innerH;
  return { x, y };
}

/** y-pixel for a horizontal reference line (a floor / ceiling) in the same box. */
export function refLineY(value: number, height: number, domain: { min: number; max: number }): number {
  const pad = 1;
  const innerH = height - pad * 2;
  const span = domain.max - domain.min;
  const ratio = span === 0 ? 0.5 : (value - domain.min) / span;
  return pad + (1 - ratio) * innerH;
}

// --------------------------------------------------------------------------- //
// Gate checklist (one row per CALIBRATION_THRESHOLDS key)
// --------------------------------------------------------------------------- //

export interface GateRow {
  key: string;
  label: string;
  actual: string;
  required: string;
  /** ✓/✗ for hard gate rows; null for the display-only advisory row. */
  pass: boolean | null;
  /** A production-target row that does not block promotion (falsePassWilsonHi). */
  advisory: boolean;
}

/** Map a run's metrics against every CALIBRATION_THRESHOLDS gate so the UI can
 * show actual-vs-required ✓/✗. falsePassWilsonHiTarget is advisory (display only,
 * never blocks); driftAlpha is a test parameter, not a per-run gate, so it is
 * omitted here. The promote gate passes iff every non-advisory row passes — which
 * mirrors the backend's `status === 'eligible'` (asserted in tests). */
export function gateChecklist(run: JudgeEvalRunDto): GateRow[] {
  const t = CALIBRATION_THRESHOLDS;
  return [
    {
      key: 'minLabels',
      label: 'Golden labels',
      actual: String(run.nLabels),
      required: `≥ ${t.minLabels}`,
      pass: run.nLabels >= t.minLabels,
      advisory: false,
    },
    {
      key: 'minDefiniteFail',
      label: 'Definite fails',
      actual: String(run.nDefiniteFail),
      required: `≥ ${t.minDefiniteFail}`,
      pass: run.nDefiniteFail >= t.minDefiniteFail,
      advisory: false,
    },
    {
      key: 'agreementWilsonLoFloor',
      label: 'Agreement (Wilson lo)',
      actual: fmtPct(run.agreementWilsonLo),
      required: `≥ ${fmtPct(t.agreementWilsonLoFloor)}`,
      pass: run.agreementWilsonLo >= t.agreementWilsonLoFloor,
      advisory: false,
    },
    {
      key: 'kappaFloor',
      label: "Cohen's κ",
      actual: run.cohenKappa.toFixed(2),
      required: `≥ ${t.kappaFloor.toFixed(2)}`,
      pass: run.cohenKappa >= t.kappaFloor,
      advisory: false,
    },
    {
      key: 'maxObservedFalsePass',
      label: 'False-pass count',
      actual: String(run.falsePassCount),
      required: `= ${t.maxObservedFalsePass}`,
      pass: run.falsePassCount <= t.maxObservedFalsePass,
      advisory: false,
    },
    {
      key: 'falsePassWilsonHiTarget',
      label: 'False-pass Wilson hi',
      actual: fmtPct(run.falsePassWilsonHi),
      required: `≤ ${fmtPct(t.falsePassWilsonHiTarget)} (target)`,
      pass: null,
      advisory: true,
    },
  ];
}

/** The first failing hard-gate row's blocking sentence, or null when all pass. */
export function blockingGateSentence(run: JudgeEvalRunDto): string | null {
  const failed = gateChecklist(run).find((r) => r.pass === false);
  if (!failed) return null;
  return `Blocked: ${failed.label.toLowerCase()} is ${failed.actual}, gate requires ${failed.required}.`;
}

export interface GateSummary {
  /** Hard (non-advisory) gates that pass. */
  passed: number;
  /** Total hard (non-advisory) gates. */
  total: number;
  /** The first failing hard gate's sentence, or null when all pass. */
  blocker: string | null;
  /** Mirrors the backend verdict — promotable iff every hard gate passes. */
  eligible: boolean;
}

/** One-line verdict for the band atop the detail page: how many hard gates pass,
 * the blocking sentence (if any), and whether the judge is promotable. Advisory
 * rows (display-only targets) are excluded from the count so "N of M gates" only
 * ever reflects gates that can actually block. */
export function gateSummary(run: JudgeEvalRunDto): GateSummary {
  const hard = gateChecklist(run).filter((r) => !r.advisory);
  return {
    passed: hard.filter((r) => r.pass === true).length,
    total: hard.length,
    blocker: blockingGateSentence(run),
    eligible: run.status === 'eligible',
  };
}

// --------------------------------------------------------------------------- //
// Per-label correctness overlay + tab filtering
// --------------------------------------------------------------------------- //

export type Correctness = 'match' | 'mismatch' | 'indeterminate';

/** Classify a scored label for the per-label glyph. 'indeterminate' is honest
 * degradation (no data source) — it is NEVER folded into 'mismatch' so a grey
 * abstain can never be mistaken for a dangerous miss. */
export function correctness(gold: JudgeVerdict, judge: JudgeVerdict): Correctness {
  if (judge === 'indeterminate') return 'indeterminate';
  return gold === judge ? 'match' : 'mismatch';
}

export const LABEL_TABS = ['all', 'wrong', 'falsePass', 'indeterminate'] as const;
export type LabelTab = (typeof LABEL_TABS)[number];

export const LABEL_TAB_META: Record<LabelTab, { label: string }> = {
  all: { label: 'All' },
  wrong: { label: 'Wrong' },
  falsePass: { label: 'False-pass' },
  indeterminate: { label: 'Indeterminate' },
};

/** Does a scored row belong in a given tab? 'wrong' = a definite disagreement
 * (excludes indeterminate, which is honest degradation, not a wrong call). */
export function rowInTab(row: { gold: JudgeVerdict; judge: JudgeVerdict }, tab: LabelTab): boolean {
  switch (tab) {
    case 'all':
      return true;
    case 'wrong':
      return correctness(row.gold, row.judge) === 'mismatch';
    case 'falsePass':
      return isFalsePass(row);
    case 'indeterminate':
      return row.judge === 'indeterminate';
  }
}

/** Land on the most safety-relevant non-empty view: false-passes first (the
 * dangerous class — a non-compliant chart the judge wrongly cleared), then any
 * definite mismatch, otherwise 'All'. Mirrors the "surface the worst cases first"
 * default that error-analysis tools converge on. */
export function defaultLabelTab(rows: Array<{ gold: JudgeVerdict; judge: JudgeVerdict }>): LabelTab {
  if (rows.some((r) => rowInTab(r, 'falsePass'))) return 'falsePass';
  if (rows.some((r) => rowInTab(r, 'wrong'))) return 'wrong';
  return 'all';
}
