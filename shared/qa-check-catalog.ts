/**
 * Check-catalog contract — the single cross-package definition shared by the
 * backend (catalog, resolution, runners) and the frontend admin UI
 * (`@shared/qa-check-catalog`). Browser-safe literals + types only.
 *
 * Slice 1 introduces NEW types here rather than widening the existing
 * `qa-chart-audit` `AuditFinding`/`CheckStatus`, so the live engine keeps
 * working until slice 2 migrates it.
 */

import type { ChartAuditKind } from './qa.js';
import type { FindingSeverity, GatePolicy } from './qa-policy.js';
import type { AuditRail } from './qa-chart-audit.js';

/** The three instrument bands. */
export const CHECK_LAYER_VALUES = ['compliance', 'decline', 'outcome'] as const;
export type CheckLayer = (typeof CHECK_LAYER_VALUES)[number];

/** The closed set of assessment strategies. New types require a code deploy. */
export const CHECK_RUNNER_TYPE_VALUES = [
  'presence',
  'timeliness_window',
  'cadence',
  'cross_artifact_consistency',
  'quantified_threshold',
  'eol_visit_pattern',
  'note_status_rollup',
  'llm_rubric',
] as const;
export type CheckRunnerType = (typeof CHECK_RUNNER_TYPE_VALUES)[number];

export const CHECK_SOURCE_VALUES = ['seed', 'custom'] as const;
export type CheckSource = (typeof CHECK_SOURCE_VALUES)[number];

/**
 * How a check is enforced at audit time.
 *  - `active`   — runs and gates per its gatePolicy.
 *  - `evaluate` — SHADOW: runs and is recorded ("would have fired"), but is
 *                 COMPLETELY excluded from billing readiness; it can never block
 *                 or make a chart overridable.
 *  - `disabled` — off (excluded entirely, same as enabled=false).
 */
export const CHECK_ENFORCEMENT_VALUES = ['active', 'evaluate', 'disabled'] as const;
export type CheckEnforcement = (typeof CHECK_ENFORCEMENT_VALUES)[number];

export function isCheckEnforcement(value: string): value is CheckEnforcement {
  return (CHECK_ENFORCEMENT_VALUES as readonly string[]).includes(value);
}

export function isCheckRunnerType(value: string): value is CheckRunnerType {
  return (CHECK_RUNNER_TYPE_VALUES as readonly string[]).includes(value);
}

/** Closed operator vocabulary for `appliesWhen` predicates (no expression language). */
export const PREDICATE_OPERATOR_VALUES = ['eq', 'neq', 'gt', 'lt', 'in', 'exists', 'truthy'] as const;
export type PredicateOperator = (typeof PREDICATE_OPERATOR_VALUES)[number];

/** A single structured applicability predicate. `fact` is a dot-path into the snapshot. */
export interface AppliesWhenPredicate {
  fact: string;
  operator: PredicateOperator;
  value?: unknown;
}

/** Explainability record stored on every finding (LaunchDarkly-style reason). */
export interface EvaluationReason {
  /** Which check@version fired. */
  checkId: string;
  checkVersion: number;
  runnerType: CheckRunnerType;
  /** Human-readable summary of why this status was produced. */
  summary: string;
  /** Input values that drove the verdict (opaque IDs / values only — no PHI narrative). */
  inputs?: Record<string, unknown>;
}

/** A check definition merged with any per-org override — what the engine consumes. */
export interface ResolvedCheck {
  id: string;
  ownerOrgId: string | null;
  instrumentItem: string | null;
  layer: CheckLayer;
  label: string;
  runnerType: CheckRunnerType;
  params: Record<string, unknown>;
  appliesWhen: AppliesWhenPredicate[] | null;
  rail: AuditRail;
  severity: FindingSeverity;
  gatePolicy: GatePolicy;
  citationId: string | null;
  agencyPolicy: boolean;
  kinds: ChartAuditKind[];
  source: CheckSource;
  /** The CheckDefinition.version this resolution used (for finding provenance). */
  version: number;
  rubricVersion: number;
  /** Effective enforcement (override ?? def ?? 'active'). */
  enforcement: CheckEnforcement;
  /** True when enforcement is 'evaluate' — the check RUNS but is shadow: its
   * findings are recorded ("would have fired") and NEVER gate billing. */
  shadow: boolean;
}

/** Raw catalog row as returned by the API (mirrors CheckDefinition columns). */
export interface CheckDefinitionDto {
  id: string;
  ownerOrgId: string | null;
  instrumentItem: string | null;
  layer: CheckLayer;
  label: string;
  runnerType: CheckRunnerType;
  params: Record<string, unknown>;
  appliesWhen: AppliesWhenPredicate[] | null;
  rail: AuditRail;
  severity: FindingSeverity;
  gatePolicy: GatePolicy;
  citationId: string | null;
  agencyPolicy: boolean;
  kinds: ChartAuditKind[];
  source: CheckSource;
  version: number;
  rubricVersion: number;
  enabledDefault: boolean;
  sortOrder: number;
  /** Global enforcement default; defaults to 'active'. */
  enforcement: CheckEnforcement;
}

export interface CheckOverrideDto {
  checkDefinitionId: string;
  enabled: boolean | null;
  severity: FindingSeverity | null;
  gatePolicy: GatePolicy | null;
  paramsOverride: Record<string, unknown> | null;
  rubricVersion: number | null;
  baseVersionSeen: number;
  /** Per-org enforcement override; null inherits the global default. */
  enforcement: CheckEnforcement | null;
}

/** One row of the admin "effective config" view: resolved value + override metadata. */
export interface EffectiveCheckRow extends ResolvedCheck {
  enabled: boolean;
  isOverridden: boolean;
  /** True when the override was authored against an older CheckDefinition.version. */
  isStale: boolean;
}

/** One grounded citation the preview judge returned, after server validation. */
export interface PreviewCitation {
  /** A citable period-chart section id (validated against the backend allow-list). */
  section: string;
  /** A verbatim excerpt the judge quoted, verified to appear in the chart context. */
  quote: string;
}

/** NDJSON frames streamed by POST /api/app/qa/checks/:id/preview/stream. */
export type PreviewStreamFrame =
  | { type: 'rationale'; delta: string }
  | {
      type: 'result';
      verdict: 'pass' | 'fail' | 'indeterminate';
      confidence: number;
      citations: PreviewCitation[];
      latencyMs: number;
    }
  | { type: 'disabled' }
  | { type: 'error'; message: string };
