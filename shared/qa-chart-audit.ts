/**
 * Chart-audit contract — the single cross-package definition shared by the
 * audit engine and the console (`@shared/qa-chart-audit`). Check definitions
 * are static data: rails, severities, and the gatesBilling flag (the
 * customer's drop-dead list made explicit). Browser-safe literals only.
 */

import type { FindingSeverity, GatePolicy } from './qa-policy.js';
import type { ChartAuditKind, ChartAuditStatus, ChartAuditTier } from './qa.js';
import type { QaClockId } from './qa-citations.js';
import type { EvaluationReason } from './qa-check-catalog.js';
import type { ReviewFindingItem } from './qa-review.js';

export const AUDIT_RAIL_VALUES = ['technical', 'clinical', 'quality', 'eol'] as const;

export type AuditRail = (typeof AUDIT_RAIL_VALUES)[number];

/** Display labels — 'eol' is an initialism, so CSS capitalize ('Eol') is wrong. */
export const AUDIT_RAIL_LABELS: Record<AuditRail, string> = {
  technical: 'Technical',
  clinical: 'Clinical',
  quality: 'Quality',
  eol: 'EOL',
};

/** Tier display labels — 'manager_review' shows as 'Leadership' per corpus (customer SOP). */
export const AUDIT_TIER_LABELS: Record<ChartAuditTier, string> = {
  line_qa: 'Line QA',
  manager_review: 'Leadership',
  executive_audit: 'Executive',
};

/** Kind display labels — 'gip' is an initialism, so CSS capitalize ('Gip') is wrong. */
export const AUDIT_KIND_LABELS: Record<ChartAuditKind, string> = {
  active: 'Active',
  discharge: 'Discharge',
  gip: 'GIP',
  admission: 'Admission',
  recert: 'Recert',
  long_stay: 'Long Stay',
};

export const AUDIT_CHECK_IDS = [
  'timeliness',
  'completeness',
  'continuity',
  'patient_rights',
  'gip_daily_justification',
  'cti_complete',
  'quantitative_decline',
  'eligibility_prognosis',
  'hope_status',
  'hvldl',
] as const;

export type AuditCheckId = (typeof AUDIT_CHECK_IDS)[number];

export interface AuditCheckDef {
  label: string;
  rail: AuditRail;
  severity: FindingSeverity;
  /** The drop-dead-list flag — failures hold billing. */
  gatesBilling: boolean;
  /** Kinds this check applies to; empty = all kinds. */
  kinds: readonly ChartAuditKind[];
  /** Citation popover source; null for agency-policy-only checks. */
  citationId: QaClockId | null;
  /** Shown when the check is agency policy rather than regulation. */
  agencyPolicy: boolean;
}

export const AUDIT_CHECK_DEFS: Record<AuditCheckId, AuditCheckDef> = {
  timeliness: {
    label: 'Documentation timeliness',
    rail: 'technical',
    severity: 'mid',
    gatesBilling: true,
    kinds: [],
    citationId: null,
    agencyPolicy: true,
  },
  completeness: {
    label: 'Documentation completeness',
    rail: 'technical',
    severity: 'high',
    gatesBilling: true,
    kinds: [],
    citationId: null,
    agencyPolicy: true,
  },
  continuity: {
    label: 'Visit cadence vs plan of care',
    rail: 'technical',
    severity: 'mid',
    gatesBilling: true,
    kinds: [],
    citationId: 'physician_signature',
    agencyPolicy: false,
  },
  patient_rights: {
    label: "Patient's rights acknowledgment",
    rail: 'technical',
    severity: 'high',
    gatesBilling: true,
    kinds: [],
    citationId: 'patient_rights',
    agencyPolicy: false,
  },
  gip_daily_justification: {
    label: 'GIP daily justification',
    rail: 'clinical',
    severity: 'high',
    gatesBilling: true,
    kinds: ['gip'],
    citationId: 'gip_daily_justification',
    agencyPolicy: false,
  },
  cti_complete: {
    label: 'CTI signed + physician narrative',
    rail: 'clinical',
    severity: 'high',
    gatesBilling: true,
    kinds: ['gip', 'admission', 'recert', 'long_stay'],
    citationId: 'cti_complete',
    agencyPolicy: false,
  },
  quantitative_decline: {
    label: 'Quantitative decline data',
    rail: 'clinical',
    severity: 'mid',
    gatesBilling: false,
    kinds: [],
    citationId: null,
    agencyPolicy: true,
  },
  eligibility_prognosis: {
    label: 'Eligibility & prognosis support',
    rail: 'clinical',
    severity: 'high',
    gatesBilling: true,
    kinds: ['recert'],
    citationId: 'cti_complete',
    agencyPolicy: false,
  },
  hope_status: {
    label: 'HOPE / HQRP measures',
    rail: 'quality',
    severity: 'mid',
    gatesBilling: false,
    kinds: [],
    citationId: 'hqrp_threshold',
    agencyPolicy: false,
  },
  hvldl: {
    label: 'Visits in last days of life (HVLDL)',
    rail: 'eol',
    severity: 'mid',
    gatesBilling: false,
    kinds: ['discharge'],
    citationId: 'hvldl',
    agencyPolicy: false,
  },
};

export const CHECK_STATUS_VALUES = ['pass', 'fail', 'not_applicable', 'indeterminate'] as const;

export type CheckStatus = (typeof CHECK_STATUS_VALUES)[number];

/** One computed check result; doubles as the persisted finding shape. */
export interface AuditFinding {
  checkId: string;
  label: string;
  rail: AuditRail;
  status: CheckStatus;
  machineStatus: CheckStatus;
  adjudication: 'pending' | 'confirmed' | 'overridden' | 'na';
  adjudicationReason: string | null;
  severity: FindingSeverity;
  gatesBilling: boolean;
  /** Full resolved (per-org) billing gate: hard_block | override_with_reason |
   * advisory. `gatesBilling` is the hard_block shorthand; this carries the soft
   * gate a graduated rubric earns so billingReadiness can mark a chart overridable. */
  gatePolicy: GatePolicy;
  detail: string;
  citationId: QaClockId | null;
  agencyPolicy: boolean;
  dollarExposure: number | null;
  /** Provenance: which check@version produced this + why (slice-1 EvaluationReason). */
  reason: EvaluationReason;
  /** True when the check ran under 'evaluate' enforcement (SHADOW): the finding is
   * recorded ("would have fired") but is COMPLETELY excluded from billing
   * readiness — it can never block or make a chart overridable. Additive; absent
   * on already-frozen findings, treated as non-shadow. */
  shadow?: boolean;
}

export interface GipDayRow {
  date: string;
  hasRnSignedNote: boolean;
  exposureUsd: number;
}

export interface ChartAuditListItem {
  id: string;
  kind: ChartAuditKind;
  tier: ChartAuditTier;
  status: ChartAuditStatus;
  openedAt: string;
  patientName: string;
  patientMrn: string;
  referralId: string;
  /** Period this audit is scoped to; null for legacy referral-only audits. */
  episodeId: string | null;
  /** Human name of the AuditDefinition this audit ran (e.g. "Clinical QA Audit"); null if unpinned. */
  auditDefinitionName: string | null;
  /** True when this audit is the frozen result of an agent run (judges only,
   *  confirm/dismiss adjudication) rather than a definition-based audit. */
  agentRun: boolean;
  branch: string;
  serviceLine: string;
  /** Open-finding rollup for the list row. */
  openHighFindings: number;
  openMidFindings: number;
  billingReady: boolean;
  signedOffAt: string | null;
  signedOffBy: string | null;
  /** Staff.id of the reviewer this audit is routed to; null = unassigned. */
  assignedTo: string | null;
}

export interface ChartAuditDetail extends ChartAuditListItem {
  findings: AuditFinding[];
  /** Ad-hoc findings raised during this review, ordered by seq. */
  reviewFindings: ReviewFindingItem[];
  gipDayGrid: GipDayRow[] | null;
  /** From @shared/qa-policy billingReadiness over the effective findings. */
  readiness: 'ready' | 'overridable' | 'blocked';
}

export interface SignOffResponse {
  id: string;
  status: ChartAuditStatus;
  signedOffAt: string;
  signedOffBy: string;
  signedOffTier: ChartAuditTier;
}
