/**
 * QA dashboard payload — the single cross-package contract for
 * GET /api/app/qa/dashboard (`@shared/qa-dashboard`). Browser-safe.
 */

import type { ComplianceRow, ComplianceOwner } from './qa-compliance.js';
import type { ConsequenceLane } from './qa.js';
import type { HqrpScore } from './qa-hope-recon.js';

export interface PaymentTile {
  /** Sum of all payment-lane item exposures, USD (estimated). */
  atRiskUsd: number;
  /** Sum of daily accrual rates across accruing items; 0 when nothing accrues. */
  accruesPerDayUsd: number;
}

export interface HqrpTile {
  score: HqrpScore;
  /** "Next N must land timely" — 0 when at/above the cliff. */
  timelySubmissionsToCliff: number;
  /** ≈4% of trailing-year claims, rounded to $1k (estimated). */
  apuDollarEstimateUsd: number;
}

export interface SurveyTile {
  /** overdueIdg + openHighFindings. */
  count: number;
  overdueIdg: number;
  openHighFindings: number;
  /** YYYY-MM-DD of the newest binder snapshot; null when none saved. */
  binderSnapshotDate: string | null;
}

export const NEEDS_ATTENTION_KIND_VALUES = ['deadline', 'iqies', 'audit'] as const;
export type NeedsAttentionKind = (typeof NEEDS_ATTENTION_KIND_VALUES)[number];

export interface NeedsAttentionMeasure {
  kind: 'usd' | 'days_late' | 'days_open';
  value: number;
  /** Non-null only for accruing payment items (rendered "$1,005 ↗"). */
  accruesPerDayUsd: number | null;
}

export interface NeedsAttentionItem {
  /** Stable: `deadline:<rowId>` | `iqies:<reconId>` | `audit:<auditId>`. */
  id: string;
  kind: NeedsAttentionKind;
  patientName: string | null;
  patientMrn: string | null;
  referralId: string | null;
  /** Patients-module id for chart links; null for legacy referrals without patient linking. */
  patientId: string | null;
  /** The factual gap only, e.g. "NOE 5 days late" — no statute or consequence text. */
  description: string;
  citationId: string | null;
  lane: ConsequenceLane;
  /**
   * One-sentence consequence, e.g. "Provider-liable days accruing since
   * election" — shown (with the citation) in the lane pill's hover popover,
   * never inline in the row.
   */
  consequence: string | null;
  measure: NeedsAttentionMeasure;
  /**
   * deadline → the row's derived owner (always present, one-name rule);
   * iqies/audit → null (recon rows carry no owner; audits use assignment).
   */
  owner: ComplianceOwner | null;
  /** True only for audit items with no `assignedTo`; always false otherwise. */
  unassigned: boolean;
  /** kind=audit only — Staff.id of the audit's reviewer, for the inline assignee menu. */
  assignedTo: string | null;
  /** kind=deadline only — the full row, for the inline owner-reassign menu. */
  deadline: ComplianceRow | null;
  /** kind=audit only — keys the inline assignee menu's chart-audit task id. */
  auditId: string | null;
}

export interface QaDashboard {
  /** YYYY-MM-DD. */
  referenceDate: string;
  tiles: { payment: PaymentTile; hqrp: HqrpTile; survey: SurveyTile };
  /** Ranked, capped at `DASHBOARD_ITEM_CAP` (qa-exposure.ts); `totalItems` is uncapped. */
  items: NeedsAttentionItem[];
  totalItems: number;
  /** For the "All M deadlines →" CardAction. */
  totalDeadlines: number;
}
