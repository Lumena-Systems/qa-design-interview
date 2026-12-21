/**
 * OASIS assessment cross-package contract — the single definition of the OASIS
 * value sets AND record shapes shared by the backend and the frontend (the
 * frontend imports them as `@shared/oasis-assessment`; see the `shared-constants`
 * rule). Both `types/oasis-assessment.ts` files are thin re-export shims over
 * this module.
 *
 * App-layer unions (the OASIS status machine carries hyphens, so the column is
 * String-typed and the app enforces the set). The status set spans the pre-lock
 * authoring/QA pipeline and the HCHB CMS-side state machine. Keep this module
 * browser-safe — literals, type declarations, and pure helpers only (no Node /
 * Prisma / pg imports) — so the frontend can bundle it.
 */

export const OASIS_ASSESSMENT_TYPE_VALUES = [
  'SOC',
  'ROC',
  'Recert',
  'Transfer',
  'Discharge',
] as const;

export type OasisAssessmentType = (typeof OASIS_ASSESSMENT_TYPE_VALUES)[number];

export const OASIS_ASSESSMENT_STATUS_VALUES = [
  // Pre-lock authoring + QA pipeline (upstream of the HCHB diagram).
  'draft',
  'in-progress',
  'submitted',
  'in-qa',
  'qa-approved',
  'qa-edits-pending',
  'qa-edits-declined',
  // HCHB CMS-side state machine.
  'locked',
  'sent',
  'accepted',
  'rejected',
  'do-not-send',
  'key-field-correction',
  'non-key-field-correction',
  'inactivated',
] as const;

export type OasisAssessmentStatus = (typeof OASIS_ASSESSMENT_STATUS_VALUES)[number];

/**
 * Severity of a scrubber/validator finding. `error` is the blocking ("fatal")
 * level — lock requires zero of them; `warning` and `info` are advisory. The
 * corpus OASIS-Check surfaces all three levels (e.g. "171 errors and 37
 * warnings", plus info-level notes).
 */
export const OASIS_FINDING_SEVERITY_VALUES = ['error', 'warning', 'info'] as const;

export type OasisFindingSeverity = (typeof OASIS_FINDING_SEVERITY_VALUES)[number];

/**
 * Scrubber finding categories — how a finding is grouped for review. Mirrors the
 * standard OASIS scrubber buckets the corpus describes (fatal audit edits,
 * clinical inconsistencies, diagnosis-coding edits, process-measure edits, and
 * grouper-validity edits). The validator emits `fatal-audit` and
 * `clinical-inconsistency` today; the others are populated as their rules land
 * (diagnosis coding and grouper checks ship with later OASIS sub-tickets).
 */
export const OASIS_FINDING_CATEGORY_VALUES = [
  'fatal-audit',
  'clinical-inconsistency',
  'diagnosis-coding',
  'process-measure',
  'grouper-validity',
] as const;

export type OasisFindingCategory = (typeof OASIS_FINDING_CATEGORY_VALUES)[number];

/** Statuses where the assessment can still be edited. */
export const OASIS_EDITABLE_STATUSES: ReadonlySet<OasisAssessmentStatus> =
  new Set<OasisAssessmentStatus>([
    'draft',
    'in-progress',
    'submitted',
    'in-qa',
    'qa-edits-pending',
    'qa-edits-declined',
    'rejected',
    'key-field-correction',
    'non-key-field-correction',
    'inactivated',
  ]);

export function isOasisEditable(status: OasisAssessmentStatus): boolean {
  return OASIS_EDITABLE_STATUSES.has(status);
}

/** Statuses where the assessment has at least been locked once (POC can pull from it). */
export const OASIS_POST_LOCK_STATUSES: ReadonlySet<OasisAssessmentStatus> = new Set([
  'locked',
  'sent',
  'accepted',
  'rejected',
  'do-not-send',
  'key-field-correction',
  'non-key-field-correction',
  'inactivated',
]);

export function isOasisPostLock(status: OasisAssessmentStatus): boolean {
  return OASIS_POST_LOCK_STATUSES.has(status);
}

/** Statuses still in active authoring — surfaces as "open" in caseload / blocks recert-due tasks. */
export const OASIS_OPEN_STATUSES: ReadonlySet<OasisAssessmentStatus> = new Set([
  'draft',
  'in-progress',
  'submitted',
  'in-qa',
  'qa-approved',
  'qa-edits-pending',
  'qa-edits-declined',
]);

export function isOasisOpen(status: OasisAssessmentStatus): boolean {
  return OASIS_OPEN_STATUSES.has(status);
}

// ── Reason for assessment ─────────────────────────────────────────────────────

/**
 * Assessment reason — the CMS M0100 code list (matches the `isc_id` codes in
 * `isc_mstr.csv`). Shared because both tiers key the assessment and the catalog
 * off it.
 */
export type OasisAssessmentReason =
  | '01' // Start of Care
  | '03' // Resumption of Care
  | '04' // Recertification
  | '05' // Other Follow-up
  | '06' // Transfer to Inpatient (no DC)
  | '07' // Transfer to Inpatient (with DC)
  | '08' // Death at Home
  | '09' // Discharge from Agency
  | 'XX'; // Inactive / cross-cutting items

// ── Answer values ─────────────────────────────────────────────────────────────

/**
 * Single-select / checklist values are stored as string arrays so checklist
 * (multi-select) fits the same shape. `code` items always have length-1 arrays;
 * `text`/`number`/`date` items use their own scalar.
 */
export type OasisAnswerValue =
  | { kind: 'code'; valueId: string }
  | { kind: 'checklist'; valueIds: string[] }
  | { kind: 'text'; value: string }
  | { kind: 'number'; value: number }
  | { kind: 'date'; value: string }
  | { kind: 'icd'; code: string; description?: string };

/** Map from full itemId → current answer. */
export type OasisAnswers = Record<string, OasisAnswerValue>;

// ── Findings & QA edits ───────────────────────────────────────────────────────

/** Cross-cutting validator output, attached to the assessment for UI display. */
export interface OasisValidationError {
  /** Item id (full or display) the error references; "*" for assessment-level errors. */
  item: string;
  /** Severity — `error` blocks lock, `warning`/`info` are advisory. */
  severity: OasisFindingSeverity;
  /**
   * Review bucket this finding belongs to (fatal audit, clinical inconsistency, …).
   * Optional by intent: the current validator always sets it, but findings
   * persisted before categories existed (older `validationErrors` JSONB) have
   * none, and `fromJsonb` does not backfill — so consumers must treat it as
   * possibly absent on historical records.
   */
  category?: OasisFindingCategory;
  /** Human-readable message. */
  message: string;
  /** Validator rule id for traceability (e.g. "required", "allowed-value", "x-m1342-wound"). */
  ruleId: string;
}

/** Finding counts split by severity tier. `error` is the blocking (fatal) count. */
export interface OasisFindingSummary {
  error: number;
  warning: number;
  info: number;
  total: number;
}

/**
 * Count findings by severity. The single source of truth for "how many fatal /
 * warning / info findings does this assessment have" — lock gating keys off
 * `error`, and the console renders the per-tier counts. Lives here (browser-safe)
 * so the backend and the frontend count findings the same way.
 */
export function summarizeOasisFindings(
  // Only the severity tier matters here, so any finding shape that carries one
  // (OASIS or HOPE validation errors) can be summarized by this one function.
  findings: readonly Pick<OasisValidationError, 'severity'>[],
): OasisFindingSummary {
  const summary: OasisFindingSummary = { error: 0, warning: 0, info: 0, total: 0 };
  for (const finding of findings) {
    summary[finding.severity] += 1;
    summary.total += 1;
  }
  return summary;
}

export interface OasisQaEdit {
  id: string;
  /** Item the edit targets (full itemId). */
  itemId: string;
  /** Pre-edit answer, JSON-serialised so any answer kind round-trips. */
  priorValueJson: string;
  /** Suggested answer, JSON-serialised. */
  suggestedValueJson: string;
  suggestedBy: string;
  suggestedAt: string;
  status: 'pending' | 'accepted' | 'declined';
  reviewedAt?: string;
  reviewedBy?: string;
  declineReason?: string;
}

/**
 * Outcome of a whole-assessment QA review decision (distinct from the per-item
 * `OasisQaEdit` suggestions above). `approved` advances the assessment to
 * `qa-approved`; `returned` sends it back to the clinician (`in-progress`) for
 * correction with a required reason.
 */
export const OASIS_QA_REVIEW_OUTCOME_VALUES = ['approved', 'returned'] as const;

export type OasisQaReviewOutcome = (typeof OASIS_QA_REVIEW_OUTCOME_VALUES)[number];

/**
 * A QA reviewer's decision on a completed assessment. Appended to the
 * assessment's `qaReviews` log so the full review history (who reviewed, when,
 * the outcome, and the return reason) is retained across review cycles — a
 * return followed by a re-submission and approval leaves three entries. The
 * reviewer never edits clinician answers here; corrections go back via
 * `returned`.
 */
export interface OasisQaReview {
  id: string;
  outcome: OasisQaReviewOutcome;
  reviewedBy: string;
  reviewedAt: string;
  /** Required when `outcome === 'returned'`; the reason the assessment was sent back. */
  reason?: string;
}

// ── Assessment record ─────────────────────────────────────────────────────────

/**
 * OASIS assessment record — a fully-answered instance of the CMS-published
 * OASIS-E2 item set, attached to a referral and (typically) a visit.
 *
 * Stores only the patient-specific answers (keyed by full `itemId`) plus the
 * lock-state machine; the CMS item catalog is a separate read-only resource.
 * Per-item edit history lives in `OasisItemEdit` so the payload stays compact
 * and the edit log is naturally tamper-evident (HIPAA §164.312 audit trail).
 *
 * Corrections never edit a committed record in place: unlock and key-field
 * correction both spawn a sibling with `revisionNumber: 0` and
 * `parentAssessmentId` set, preserving the original record's audit chain.
 */
export interface OasisAssessment {
  id: string;
  referralId: string;
  type: OasisAssessmentType;
  /** Maps to the CMS M0100 reason code (e.g. "01" for SOC). */
  reason: OasisAssessmentReason;
  visitId?: string;
  assessingClinicianId: string;
  assessingClinicianName: string;
  assessmentDate: string;
  status: OasisAssessmentStatus;
  /** Per-item answers, keyed by full itemId. */
  answers: OasisAnswers;
  validationErrors: OasisValidationError[];
  qaEdits: OasisQaEdit[];
  /** Whole-assessment QA review decisions, append-only and newest-last. */
  qaReviews: OasisQaReview[];

  /**
   * HH PPS grouper output (HIPPS / case-mix code), derived after lock from the
   * locked answers. Absent until the grouper runs; explicitly `null` when a lock
   * transition recomputes the grouping and CMS rules yield no group, so a stale
   * code from a prior lock is cleared rather than left behind (LUM-308 / LUM-309).
   */
  hippsCode?: string | null;

  // ── Revision tracking ───────────────────────────────────────────────────────
  /**
   * Revision number per the CMS submission protocol. 0 = original submission (or
   * a sibling spawned by unlock / key-field correction). Increments on each
   * non-key-field correction.
   */
  revisionNumber: number;
  /**
   * When this assessment was spawned from an earlier one (via unlock or key-field
   * correction), the parent's id. The new sibling starts at revision 0 and the
   * parent retains its lifecycle position.
   */
  parentAssessmentId?: string;

  // ── Lifecycle timestamps ──────────────────────────────────────────────────
  lockedAt?: string;
  lockedBy?: string;
  /** When the assessment was transmitted to iQIES (post-lock). */
  sentAt?: string;
  /** iQIES batch this transmission belonged to. */
  exportBatchId?: string;
  /** When CMS responded (accepted or rejected). */
  cmsResponseAt?: string;
  cmsRejectionReason?: string;

  /** Mark-do-not-send metadata (opt-out from Locked). */
  doNotSendAt?: string;
  doNotSendBy?: string;
  doNotSendReason?: string;

  /** Inactivation metadata (terminal opt-out from Accepted). */
  inactivatedAt?: string;
  inactivatedBy?: string;
  inactivationReason?: string;

  /** Reason supplied when the assessment is amended after locking. */
  amendmentReason?: string;
  amendedAt?: string;
  amendedBy?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Append-only per-item edit record. Stored separately from the assessment so the
 * assessment payload stays compact and the edit log is naturally tamper-evident.
 */
export interface OasisItemEdit {
  id: string;
  assessmentId: string;
  itemId: string;
  /** Display code for the editor UI (e.g. "M1830"). */
  itemDisplayCode: string;
  beforeValueJson?: string;
  afterValueJson: string;
  editedBy: string;
  editedAt: string;
  /** Lifecycle event that produced this edit. */
  reason: 'edit' | 'clear' | 'amend';
  /** When `reason === 'amend'`, the unlock justification supplied by the editor. */
  amendmentNote?: string;
}

/**
 * Read-only PDGM payment-grouping snapshot for the console's provisional
 * preview. Produced by running the same grouper used at lock over the current
 * answers WITHOUT freezing them, so a clinician can see the likely HIPPS while
 * still authoring. `hippsCode` is null until the answers are complete enough to
 * group; `ungroupableReason` then says what is still missing (PHI-free). The
 * authoritative code is the one stamped on the assessment at lock.
 */
export interface OasisGroupingPreview {
  /** 5-character HIPPS, or null when the current answers cannot be grouped yet. */
  hippsCode: string | null;
  /** Period-timing axis (HIPPS position 1). */
  timing: 'Early' | 'Later';
  /** Admission-source axis (HIPPS position 1). */
  admissionSource: 'Community' | 'Institutional';
  /** Clinical-group letter (HIPPS position 2), or null when ungroupable. */
  clinicalGroup: string | null;
  /** Human-readable clinical-group name, or null when ungroupable. */
  clinicalGroupName: string | null;
  /** Functional-impairment level (HIPPS position 3), or null when ungroupable. */
  functionalLevel: 'Low' | 'Medium' | 'High' | null;
  /** Total functional points scored from M1800–M1860 / M1033. */
  functionalPoints: number;
  /** Comorbidity-adjustment level (HIPPS position 4). */
  comorbidityLevel: 'None' | 'Low' | 'High';
  /** Why no HIPPS could be assigned yet, when `hippsCode` is null. PHI-free. */
  ungroupableReason?: string;
  /** CMS grouper release the preview was computed against. */
  grouperVersion: string;
}
