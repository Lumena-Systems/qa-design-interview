// backend/src/shared/qa-policy.ts
/**
 * QA gate policy — the single cross-package definition shared by the backend
 * and the frontend (`@shared/qa-policy`; see the shared-constants rule).
 * Per-finding billing-gate strictness: gatesBilling findings hard-block (the
 * customer's drop-dead list), everything else is advisory. Pure and
 * browser-safe.
 */

import type { CheckStatus } from './qa-chart-audit.js';

// ── GatePolicy ───────────────────────────────────────────────────────────────

export const GATE_POLICY_VALUES = ['hard_block', 'override_with_reason', 'advisory'] as const;

export type GatePolicy = (typeof GATE_POLICY_VALUES)[number];

/** Finding severity (app-layer union — findings live in ChartAudit JSONB, no Prisma enum). */
export const FINDING_SEVERITY_VALUES = ['high', 'mid'] as const;

export type FindingSeverity = (typeof FINDING_SEVERITY_VALUES)[number];

/**
 * Full-English labels for the check-authoring severity axis (high/mid) used in
 * forms and detail/prose contexts. This is distinct from the actionable
 * advisory/holds-billing gate language rendered on findings (see
 * `@shared/qa-finding-severity`).
 */
export const FINDING_SEVERITY_LABEL: Record<FindingSeverity, string> = {
  high: 'High',
  mid: 'Medium',
};

export interface GateFinding {
  severity: FindingSeverity;
  gatesBilling: boolean;
  status: CheckStatus;
  policy?: GatePolicy;
}

export type BillingReadiness = 'ready' | 'overridable' | 'blocked';

/** Drop-dead-list findings hard-block; everything else is advisory. */
export function defaultGatePolicy(finding: Pick<GateFinding, 'gatesBilling'>): GatePolicy {
  return finding.gatesBilling ? 'hard_block' : 'advisory';
}

/** Findings that haven't concluded (indeterminate) or failed both gate, fail-closed. */
function gates(finding: Pick<GateFinding, 'status'>): boolean {
  return finding.status === 'fail' || finding.status === 'indeterminate';
}

export function billingReadiness(findings: readonly GateFinding[]): BillingReadiness {
  let overridable = false;
  for (const finding of findings) {
    if (!gates(finding)) continue;
    const policy = finding.policy ?? defaultGatePolicy(finding);
    if (policy === 'hard_block') return 'blocked';
    if (policy === 'override_with_reason') overridable = true;
  }
  return overridable ? 'overridable' : 'ready';
}
