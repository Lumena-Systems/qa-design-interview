/**
 * HOPE assessment cross-package contract — the single definition of the HOPE
 * value sets AND record shapes shared by the backend and the frontend (the
 * frontend imports them as `@shared/hope-assessment`; see the `shared-constants`
 * rule). Both `types/hope-assessment.ts` files are thin re-export shims over
 * this module.
 *
 * HOPE (Hospice Outcomes and Patient Evaluation) v1.02 replaced HIS effective
 * Oct 1, 2025 (FY 2025 Hospice Final Rule, CMS-1801-F). Up to four records per
 * hospice admission — Admission, HUV1, HUV2, Discharge — each with a calendar
 * window anchored on the hospice election date (Day 0).
 *
 * The assessment lifecycle (authoring → QA → lock → iQIES → CMS response →
 * corrections) is identical to OASIS, so the status machine, answer-value
 * shapes, and QA records are re-used from the OASIS contract rather than
 * duplicated — one definition, two consumers (see the `dry` rule). Everything
 * HOPE-specific (timepoints, windows, SFV compliance) is defined here.
 * Keep this module browser-safe — literals, type declarations, and pure
 * helpers only (no Node / Prisma / pg imports) — so the frontend can bundle it.
 */

import type {
  OasisAnswers,
  OasisAnswerValue,
  OasisAssessmentStatus,
  OasisFindingSeverity,
  OasisFindingSummary,
  OasisItemEdit,
  OasisQaEdit,
  OasisQaReview,
  OasisQaReviewOutcome,
} from './oasis-assessment.js';

// ── Lifecycle (shared with OASIS — one definition) ───────────────────────────

export {
  OASIS_ASSESSMENT_STATUS_VALUES as HOPE_ASSESSMENT_STATUS_VALUES,
  OASIS_EDITABLE_STATUSES as HOPE_EDITABLE_STATUSES,
  OASIS_POST_LOCK_STATUSES as HOPE_POST_LOCK_STATUSES,
  OASIS_OPEN_STATUSES as HOPE_OPEN_STATUSES,
  OASIS_FINDING_SEVERITY_VALUES as HOPE_FINDING_SEVERITY_VALUES,
  OASIS_QA_REVIEW_OUTCOME_VALUES as HOPE_QA_REVIEW_OUTCOME_VALUES,
  isOasisEditable as isHopeEditable,
  isOasisPostLock as isHopePostLock,
  isOasisOpen as isHopeOpen,
  summarizeOasisFindings as summarizeHopeFindings,
} from './oasis-assessment.js';

export type HopeAssessmentStatus = OasisAssessmentStatus;
export type HopeFindingSeverity = OasisFindingSeverity;
export type HopeFindingSummary = OasisFindingSummary;
export type HopeAnswerValue = OasisAnswerValue;
export type HopeAnswers = OasisAnswers;
export type HopeQaEdit = OasisQaEdit;
export type HopeQaReview = OasisQaReview;
export type HopeQaReviewOutcome = OasisQaReviewOutcome;
export type HopeItemEdit = OasisItemEdit;

// ── Timepoints ────────────────────────────────────────────────────────────────

/** A0250 "Reason for Record" — the four HOPE record timepoints. */
export const HOPE_TIMEPOINT_VALUES = ['admission', 'huv1', 'huv2', 'discharge'] as const;

export type HopeTimepoint = (typeof HOPE_TIMEPOINT_VALUES)[number];

export const HOPE_TIMEPOINT_LABELS: Record<HopeTimepoint, string> = {
  admission: 'Admission',
  huv1: 'HOPE Update Visit 1',
  huv2: 'HOPE Update Visit 2',
  discharge: 'Discharge',
};

export const HOPE_TIMEPOINT_SHORT_LABELS: Record<HopeTimepoint, string> = {
  admission: 'ADM',
  huv1: 'HUV1',
  huv2: 'HUV2',
  discharge: 'DC',
};

/** Console-facing compact labels — full words where short codes read as jargon. */
export const HOPE_TIMEPOINT_CONSOLE_LABELS: Record<HopeTimepoint, string> = {
  admission: 'Admission',
  huv1: 'HUV1',
  huv2: 'HUV2',
  discharge: 'Discharge',
};

/** A0250 answer code per timepoint (CMS HOPE v1.02 item set). */
export const HOPE_TIMEPOINT_REASON_CODES: Record<HopeTimepoint, string> = {
  admission: '1',
  huv1: '2',
  huv2: '3',
  discharge: '9',
};

export function isHopeTimepoint(value: string): value is HopeTimepoint {
  return (HOPE_TIMEPOINT_VALUES as readonly string[]).includes(value);
}

// ── Finding categories (HOPE-specific buckets) ───────────────────────────────

/**
 * Scrubber finding categories for HOPE. `fatal-audit` and
 * `clinical-inconsistency` mirror the OASIS scrubber buckets; `timeliness`
 * (visit outside its election-anchored window) and `sfv-compliance` (missed /
 * late Symptom Follow-up Visit) are hospice-specific — there is no PDGM /
 * grouper axis in per-diem hospice.
 */
export const HOPE_FINDING_CATEGORY_VALUES = [
  'fatal-audit',
  'clinical-inconsistency',
  'timeliness',
  'sfv-compliance',
] as const;

export type HopeFindingCategory = (typeof HOPE_FINDING_CATEGORY_VALUES)[number];

/** Cross-cutting validator output, attached to the assessment for UI display. */
export interface HopeValidationError {
  /** Item id (full or display) the error references; "*" for assessment-level errors. */
  item: string;
  /** Severity — `error` blocks lock, `warning`/`info` are advisory. */
  severity: HopeFindingSeverity;
  /** Review bucket this finding belongs to. */
  category?: HopeFindingCategory;
  /** Human-readable message. */
  message: string;
  /** Validator rule id for traceability (e.g. "required", "x-sfv-required"). */
  ruleId: string;
}

// ── Timepoint windows (election date = Day 0) ────────────────────────────────

/** Inclusive day offsets from the election date. `null` end = no fixed window. */
export interface HopeTimepointWindowSpec {
  startDay: number;
  endDay: number;
}

/**
 * CMS HOPE completion windows: Admission within 5 calendar days of election
 * (election = Day 0), HUV1 days 6–15, HUV2 days 16–30. Discharge has no fixed
 * day window (completed at discharge for any A2115 reason).
 */
export const HOPE_TIMEPOINT_WINDOWS: Record<HopeTimepoint, HopeTimepointWindowSpec | null> = {
  admission: { startDay: 0, endDay: 5 },
  huv1: { startDay: 6, endDay: 15 },
  huv2: { startDay: 16, endDay: 30 },
  discharge: null,
};

/** Calendar-day arithmetic on YYYY-MM-DD strings, UTC-pinned (browser-safe). */
function addIsoDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Signed calendar days from `from` to `to` (positive when to > from). */
export function hopeDaysBetween(from: string, to: string): number {
  const a = new Date(`${from}T00:00:00Z`).getTime();
  const b = new Date(`${to}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}

export interface HopeTimepointWindow {
  /** First calendar date of the window (YYYY-MM-DD). */
  start: string;
  /** Last calendar date of the window (YYYY-MM-DD). */
  end: string;
}

/**
 * Concrete calendar window for a timepoint, anchored on the election date.
 * Returns null for discharge (no fixed window).
 */
export function hopeTimepointWindow(
  timepoint: HopeTimepoint,
  electionDate: string,
): HopeTimepointWindow | null {
  const spec = HOPE_TIMEPOINT_WINDOWS[timepoint];
  if (!spec) return null;
  return {
    start: addIsoDays(electionDate, spec.startDay),
    end: addIsoDays(electionDate, spec.endDay),
  };
}

export type HopeWindowStatus = 'before-window' | 'in-window' | 'past-window' | 'no-window';

/** Where a given date falls relative to the timepoint's completion window. */
export function hopeWindowStatus(
  timepoint: HopeTimepoint,
  electionDate: string,
  date: string,
): HopeWindowStatus {
  const window = hopeTimepointWindow(timepoint, electionDate);
  if (!window) return 'no-window';
  if (date < window.start) return 'before-window';
  if (date > window.end) return 'past-window';
  return 'in-window';
}

// ── Symptom Follow-up Visit (SFV) ────────────────────────────────────────────

/** Full item ids of the eight J2051 symptom-impact responses. */
export const HOPE_SYMPTOM_IMPACT_ITEM_IDS = [
  'J2051_PAIN',
  'J2051_SOB',
  'J2051_ANXIETY',
  'J2051_NAUSEA',
  'J2051_VOMITING',
  'J2051_DIARRHEA',
  'J2051_CONSTIPATION',
  'J2051_AGITATION',
] as const;

/** J2051 codes that trigger an SFV: 2 = Moderate, 3 = Severe. */
const SFV_TRIGGER_VALUE_IDS: ReadonlySet<string> = new Set(['2', '3']);

/** Calendar days allowed between the symptom-impact assessment and the SFV. */
export const HOPE_SFV_DUE_DAYS = 2;

/**
 * True when any J2051 symptom-impact response is moderate/severe, requiring an
 * in-person SFV within 2 calendar days. Applies at Admission / HUV1 / HUV2
 * (J2051 is not collected at discharge, so this is vacuously false there).
 */
export function isSfvRequired(answers: HopeAnswers): boolean {
  return HOPE_SYMPTOM_IMPACT_ITEM_IDS.some((itemId) => {
    const answer = answers[itemId];
    return answer?.kind === 'code' && SFV_TRIGGER_VALUE_IDS.has(answer.valueId);
  });
}

/**
 * SFV due date: 2 calendar days after the symptom-impact screening date
 * (J2050B). Returns null when no SFV is required by the current answers or the
 * screening date is not yet answered.
 */
export function hopeSfvDueDate(answers: HopeAnswers): string | null {
  if (!isSfvRequired(answers)) return null;
  const screeningDate = answers['J2050_B'];
  if (screeningDate?.kind !== 'date' || !screeningDate.value) return null;
  return addIsoDays(screeningDate.value, HOPE_SFV_DUE_DAYS);
}

// ── Assessment record ─────────────────────────────────────────────────────────

/**
 * HOPE assessment record — a fully-answered instance of the CMS-published
 * HOPE v1.02 item set, attached to a hospice referral.
 *
 * Stores only the patient-specific answers (keyed by full `itemId`) plus the
 * lock-state machine; the CMS item catalog is a separate read-only resource.
 * Per-item edit history lives in `HopeItemEdit` so the payload stays compact
 * and the edit log is naturally tamper-evident (HIPAA §164.312 audit trail).
 *
 * Corrections never edit a committed record in place: unlock and key-field
 * correction both spawn a sibling with `revisionNumber: 0` and
 * `parentAssessmentId` set, preserving the original record's audit chain.
 */
export interface HopeAssessment {
  id: string;
  referralId: string;
  /** A0250 reason for record. */
  timepoint: HopeTimepoint;
  /** Hospice election date — Day 0 for all timepoint windows. */
  electionDate: string;
  visitId?: string;
  assessingClinicianId: string;
  assessingClinicianName: string;
  /** Date the assessment visit occurred. */
  visitDate: string;
  status: HopeAssessmentStatus;
  /** Per-item answers, keyed by full itemId. */
  answers: HopeAnswers;
  validationErrors: HopeValidationError[];
  qaEdits: HopeQaEdit[];
  /** Whole-assessment QA review decisions, append-only and newest-last. */
  qaReviews: HopeQaReview[];

  // ── SFV compliance ──────────────────────────────────────────────────────────
  /** Due date for the in-person SFV when triggered by J2051; null otherwise. */
  sfvDueDate?: string | null;
  /** Date the in-person SFV was completed (J2052B); null until completed. */
  sfvCompletedDate?: string | null;

  // ── Revision tracking ───────────────────────────────────────────────────────
  /** 0 = original submission (or a correction sibling); increments per non-key correction. */
  revisionNumber: number;
  /** Parent id when spawned by unlock or key-field correction. */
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

// ── Compliance snapshot (timeliness & SFV panel) ─────────────────────────────

/**
 * Read-only timeliness / SFV compliance snapshot for the editor's compliance
 * panel and the console's due-window column — the hospice analog of the OASIS
 * PDGM grouping preview (per-diem hospice has no HIPPS).
 */
export interface HopeCompliance {
  timepoint: HopeTimepoint;
  electionDate: string;
  visitDate: string;
  /** Concrete window for this timepoint; null for discharge. */
  window: HopeTimepointWindow | null;
  /** Where the visit date falls relative to the window. */
  windowStatus: HopeWindowStatus;
  /** Signed days from election to visit (visit day number). */
  visitDayNumber: number;
  /** True when current answers trigger an in-person SFV. */
  sfvRequired: boolean;
  sfvDueDate: string | null;
  sfvCompletedDate: string | null;
  /** 'not-required' | 'pending' | 'completed-on-time' | 'completed-late' | 'overdue' */
  sfvStatus: HopeSfvStatus;
}

export const HOPE_SFV_STATUS_VALUES = [
  'not-required',
  'pending',
  'completed-on-time',
  'completed-late',
  'overdue',
] as const;

export type HopeSfvStatus = (typeof HOPE_SFV_STATUS_VALUES)[number];

/**
 * Derive SFV compliance status. `today` is injected so the backend evaluates
 * with server time (clinical-safety: server time is the source of truth).
 */
export function hopeSfvStatus(
  sfvDueDate: string | null | undefined,
  sfvCompletedDate: string | null | undefined,
  today: string,
): HopeSfvStatus {
  if (!sfvDueDate) return 'not-required';
  if (sfvCompletedDate) {
    return sfvCompletedDate <= sfvDueDate ? 'completed-on-time' : 'completed-late';
  }
  return today > sfvDueDate ? 'overdue' : 'pending';
}
