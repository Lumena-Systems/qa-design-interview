// backend/src/shared/qa-finding-severity.ts
/**
 * The one severity language for every actionable finding — shared by the
 * backend and the frontend (`@shared/qa-finding-severity`; see the
 * shared-constants rule). Whether a gap is surfaced by a deterministic check,
 * an LLM judge, or a human reviewer, it reduces to exactly two states:
 *   • `advisory`      — amber; worth flagging, never holds the claim.
 *   • `holds_billing` — red;  holds the final claim until resolved/overridden.
 * The UI renders these identically regardless of source, so the reviewer reads
 * one consistent signal. Pure and browser-safe.
 */

import type { AuditFinding } from './qa-chart-audit.js';

export const ACTIONABLE_SEVERITY_VALUES = ['advisory', 'holds_billing'] as const;

export type ActionableSeverity = (typeof ACTIONABLE_SEVERITY_VALUES)[number];

/** Pill / badge label for each actionable severity. */
export const ACTIONABLE_SEVERITY_LABEL: Record<ActionableSeverity, string> = {
  advisory: 'Advisory',
  holds_billing: 'Holds claim',
};

/**
 * Reduce an AuditFinding (deterministic check or LLM judge) to the shared
 * severity language. Any gate that is not `advisory` holds the claim (red) —
 * this matches the enforcement picker (`check-fail-mode`), where the two "on"
 * modes are Advisory and "Hold claim" (= override_with_reason), and a
 * hard_block is just a stricter hold. A shadow finding is report-only and never
 * holds. NOTE: the chart-level readiness is finer-grained — an
 * override_with_reason-only chart is "overridable" (billable once a reason is
 * recorded), so the readiness chip can read amber while its findings read red.
 */
export function findingActionableSeverity(
  finding: Pick<AuditFinding, 'gatePolicy' | 'shadow'>,
): ActionableSeverity {
  if (finding.shadow) return 'advisory';
  return finding.gatePolicy !== 'advisory' ? 'holds_billing' : 'advisory';
}

/** True when a severity holds the claim — the one place that defines "red". */
export function holdsBilling(severity: ActionableSeverity): boolean {
  return severity === 'holds_billing';
}

/**
 * Read a human-finding gate from its stored column value, tolerating legacy
 * `high`/`mid` rows written before the advisory/holds-billing model: a `high`
 * finding held the claim, a `mid` finding was advisory.
 */
export function actionableSeverityFromStored(raw: string): ActionableSeverity {
  return raw === 'holds_billing' || raw === 'high' ? 'holds_billing' : 'advisory';
}
