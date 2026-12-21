// backend/src/shared/qa-judge-eval.ts
/** One source of truth for judge-eval value-sets, DTOs, metrics, and thresholds.
 * Imported on the frontend via @shared/qa-judge-eval. */

export const JUDGE_VERDICT_VALUES = ['pass', 'fail', 'indeterminate'] as const;
export type JudgeVerdict = (typeof JUDGE_VERDICT_VALUES)[number];
export function isJudgeVerdict(v: unknown): v is JudgeVerdict {
  return typeof v === 'string' && (JUDGE_VERDICT_VALUES as readonly string[]).includes(v);
}

export const LABEL_SOURCE_VALUES = ['golden', 'override', 'confirm'] as const;
export type LabelSource = (typeof LABEL_SOURCE_VALUES)[number];

export const CALIBRATION_STATUS_VALUES = ['advisory', 'candidate', 'eligible', 'regressed'] as const;
export type CalibrationStatus = (typeof CALIBRATION_STATUS_VALUES)[number];

/** A single scored example fed to the metrics core. */
export interface ScoredLabel {
  gold: JudgeVerdict;
  judge: JudgeVerdict;
  confidence?: number;
}

/** One label's outcome in a run, keyed by label id so two runs can be paired for
 * the McNemar drift test. Stored per run (scoredLabelsJson) but kept off the run
 * DTO to keep the calibration payload lean. */
export interface ScoredLabelRow {
  labelId: string;
  gold: JudgeVerdict;
  judge: JudgeVerdict;
}

/** A run's per-label outcome joined to the golden label's context + provenance —
 * the lean payload the confusion-cell drill-in and per-label overlay request on
 * demand (NOT folded into JudgeEvalRunDto, which stays summary-only). */
export interface ScoredLabelDetail extends ScoredLabelRow {
  contextText: string;
  source: LabelSource;
  secondGoldVerdict: JudgeVerdict | null;
}

/** True only for the dangerous error class: gold says fail, the judge passed it. */
export function isFalsePass(row: { gold: JudgeVerdict; judge: JudgeVerdict }): boolean {
  return row.gold === 'fail' && row.judge === 'pass';
}

export interface JudgeMetrics {
  nLabels: number;
  nDefiniteGold: number;     // gold ∈ {pass, fail}
  nDefiniteFail: number;     // gold === 'fail'
  nAgree: number;            // over definite gold AND definite judge
  agreementRate: number;
  agreementWilsonLo: number;
  agreementWilsonHi: number;
  cohenKappa: number;
  falsePassCount: number;    // judge === 'pass' && gold === 'fail'
  falsePassRate: number;     // / nDefiniteFail
  falsePassWilsonHi: number;
  failRecall: number;        // judge === 'fail' & gold === 'fail' / nDefiniteFail
  nAbstain: number;          // gold definite, judge 'indeterminate'
  coverageRate: number;      // definite-judged / nDefiniteGold
  brierScore: number | null; // null when no confidences present
  confusion: Record<JudgeVerdict, Record<JudgeVerdict, number>>; // [gold][judge]
}

export const CALIBRATION_THRESHOLDS = {
  minLabels: 40,
  minDefiniteFail: 20,
  agreementWilsonLoFloor: 0.75,
  kappaFloor: 0.6,
  maxObservedFalsePass: 0,
  falsePassWilsonHiTarget: 0.05, // production bar — display only
  driftAlpha: 0.05,
} as const;

export interface JudgeLabelDto {
  id: string;
  checkId: string;
  rubricVersion: number;
  source: LabelSource;
  goldVerdict: JudgeVerdict;
  secondGoldVerdict: JudgeVerdict | null;
  contextText: string;
  contextHash: string;
  referralId: string | null;
  judgeModel: string;
  note: string | null;
  createdBy: string;
}

export interface JudgeEvalRunDto extends JudgeMetrics {
  id: string;
  checkId: string;
  rubricVersion: number;
  judgeModel: string;
  runAt: string;
  labelScope: 'golden';
  interRaterKappa: number | null;
  status: CalibrationStatus;
  mcnemarP: number | null;
  driftFlag: boolean;
  triggeredBy: string;
}
