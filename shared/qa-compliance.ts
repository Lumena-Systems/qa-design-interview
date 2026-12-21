/**
 * Compliance-console row contract — the single cross-package definition
 * shared by the backend (compliance-rows service) and the frontend console
 * (`@shared/qa-compliance`; see the shared-constants rule). Rows are always
 * COMPUTED server-side from source dates — daysLeft is never stored.
 */

import type { ConsequenceLane, UrgencyBand } from './qa.js';
import type { QaClockId } from './qa-citations.js';

export const COMPLIANCE_ROW_TYPE_VALUES = [
  'noe',
  'notr',
  'hope_window',
  'hope_submission',
  'sfv',
  'idg',
  'adr',
  'review_correct',
  'order_signature',
  'oasis_completion',
  'oasis_submission',
  'supervision',
] as const;

export type ComplianceRowType = (typeof COMPLIANCE_ROW_TYPE_VALUES)[number];

/** Human-readable facet labels for {@link ComplianceRowType} (console filters, reports). */
export const COMPLIANCE_ROW_TYPE_LABELS: Record<ComplianceRowType, string> = {
  noe: 'NOE filing',
  notr: 'NOTR filing',
  hope_window: 'HOPE completion',
  hope_submission: 'HOPE submission',
  sfv: 'Symptom follow-up visit',
  idg: 'IDG review',
  adr: 'ADR response',
  review_correct: 'Review & Correct',
  order_signature: 'Order signature',
  oasis_completion: 'OASIS completion',
  oasis_submission: 'OASIS submission',
  supervision: 'Aide supervision',
};

/**
 * Row types whose misses are unrecoverable money (provider-liable days,
 * non-covered visits) — pinned above everything else in the ranking.
 * Everything else can wait inside the 12-month filing window.
 */
export const IRREVERSIBLE_ROW_TYPES: readonly ComplianceRowType[] = ['noe', 'notr', 'sfv'];

export const OWNER_ROLE_VALUES = [
  'case_manager',
  'certifying_physician',
  'qa_coordinator',
  'escalated',
] as const;
export type OwnerRole = (typeof OWNER_ROLE_VALUES)[number];

export const OWNER_ROLE_LABELS: Record<OwnerRole, string> = {
  case_manager: 'case manager',
  certifying_physician: 'certifying',
  qa_coordinator: 'QA coordinator',
  escalated: 'escalated',
};

export interface ComplianceOwnerEscalation {
  fromName: string;
  reason: string;
  /** YYYY-MM-DD */
  at: string;
}

export interface ComplianceOwner {
  staffId: string | null;
  name: string;
  role: OwnerRole;
  escalation: ComplianceOwnerEscalation | null;
}

export interface ComplianceRow {
  /** Stable synthetic id: `${type}:${sourceId}`. */
  id: string;
  type: ComplianceRowType;
  /** Null for agency-level rows (review_correct). */
  patientName: string | null;
  patientMrn: string | null;
  referralId: string | null;
  /** Patients-module id for chart links; null for legacy referrals without patient linking. */
  patientId: string | null;
  branch: string | null;
  serviceLine: string | null;
  /** e.g. "NOE filing", "HOPE HUV1", "ADR response (UPIC)". */
  requirement: string;
  /** One-line human detail, e.g. "Submitted, awaiting acceptance". */
  detail: string;
  lane: ConsequenceLane;
  citationId: QaClockId;
  /** YYYY-MM-DD; null = clock not running (waiting on an upstream event). */
  dueDate: string | null;
  daysLeft: number | null;
  band: UrgencyBand;
  /** Member of IRREVERSIBLE_ROW_TYPES — pinned in ranking and flagged in UI. */
  irreversible: boolean;
  /** Always present — the one person responsible right now (one-name rule). */
  owner: ComplianceOwner;
}

export interface ComplianceSummary {
  open: number;
  overdue: number;
  dueWithin2Days: number;
}
