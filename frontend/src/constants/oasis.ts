import type { AlertChipTone } from '@/components/ehr/AlertChip';
import type { StatusGlyphVariant } from '@/components/ehr/StatusGlyph';
import type {
  OasisAssessmentStatus,
  OasisAssessmentType,
} from '@/types';
import type { StatusToneColor } from '@/utils/status-tone';

/**
 * Display labels for the OASIS state machine. Kept in one place so the
 * Console table, filter bar, and per-row status indicator can't drift apart.
 */
export const OASIS_STATUS_LABEL: Record<OasisAssessmentStatus, string> = {
  // Pre-lock authoring + QA pipeline.
  draft: 'Draft',
  'in-progress': 'In Progress',
  submitted: 'Submitted',
  'in-qa': 'In QA',
  'qa-approved': 'QA Approved',
  'qa-edits-pending': 'QA Edits Pending',
  'qa-edits-declined': 'QA Edits Declined',
  // HCHB CMS-side state machine.
  locked: 'Locked',
  sent: 'Sent to iQIES',
  accepted: 'Accepted by CMS',
  rejected: 'Rejected by CMS',
  'do-not-send': 'Do Not Send',
  'key-field-correction': 'Key-Field Correction',
  'non-key-field-correction': 'Non-Key Correction',
  inactivated: 'Inactivated',
};

/**
 * Tiered rendering for each status: lifecycle states draw the StatusGlyph
 * dial (shape encodes progress, tone escalates), needs-action states render
 * the AlertChip. See `AssessmentStatusIndicator` for the shared renderer.
 */
export type OasisStatusMeta =
  | { kind: 'status'; glyph: StatusGlyphVariant; tone: StatusToneColor }
  | { kind: 'alert'; tone: AlertChipTone };

export const OASIS_STATUS_META: Record<OasisAssessmentStatus, OasisStatusMeta> = {
  // Pre-lock authoring + QA pipeline.
  draft: { kind: 'status', glyph: 'open', tone: 'slate' },
  'in-progress': { kind: 'status', glyph: 'quarter', tone: 'slate' },
  submitted: { kind: 'status', glyph: 'half', tone: 'blue' },
  'in-qa': { kind: 'status', glyph: 'half', tone: 'amber' },
  'qa-approved': { kind: 'status', glyph: 'threeQuarter', tone: 'teal' },
  'qa-edits-pending': { kind: 'alert', tone: 'amber' },
  'qa-edits-declined': { kind: 'status', glyph: 'returned', tone: 'red' },
  // HCHB CMS-side state machine.
  locked: { kind: 'status', glyph: 'threeQuarter', tone: 'emerald' },
  sent: { kind: 'status', glyph: 'threeQuarter', tone: 'blue' },
  accepted: { kind: 'status', glyph: 'complete', tone: 'emerald' },
  rejected: { kind: 'alert', tone: 'red' },
  'do-not-send': { kind: 'status', glyph: 'canceled', tone: 'slate' },
  'key-field-correction': { kind: 'status', glyph: 'returned', tone: 'orange' },
  'non-key-field-correction': { kind: 'status', glyph: 'returned', tone: 'amber' },
  inactivated: { kind: 'status', glyph: 'canceled', tone: 'slate' },
};

export const OASIS_STATUS_OPTIONS: ReadonlyArray<{
  id: OasisAssessmentStatus;
  label: string;
}> = (Object.keys(OASIS_STATUS_LABEL) as OasisAssessmentStatus[]).map((s) => ({
  id: s,
  label: OASIS_STATUS_LABEL[s],
}));

export const OASIS_TYPE_OPTIONS: ReadonlyArray<{
  id: OasisAssessmentType;
  label: string;
}> = [
  { id: 'SOC', label: 'SOC — Start of Care' },
  { id: 'ROC', label: 'ROC — Resumption of Care' },
  { id: 'Recert', label: 'Recertification' },
  { id: 'Transfer', label: 'Transfer to Inpatient Facility' },
  { id: 'Discharge', label: 'Discharge' },
];

/**
 * Assessment types that can seed a CMS-485 plan of care (Kinnser's
 * "Create 485 PLAN OF CARE" lives inside these assessments). Transfer and
 * Discharge assessments close an episode — they never start a cert period.
 */
export const OASIS_485_SOURCE_TYPES: ReadonlySet<OasisAssessmentType> = new Set<
  OasisAssessmentType
>(['SOC', 'ROC', 'Recert']);

// ── OASIS lifecycle phases ───────────────────────────────────────────────────
// The 14 statuses cluster into 6 lifecycle phases that match how users actually
// triage their worklist ("show me everything that's been sent to CMS"). The
// console filter exposes phases; the predicate expands each phase back to its
// constituent statuses, so the underlying data model and per-row badges keep
// using the full state machine.

export type OasisPhase =
  | 'authoring'
  | 'qa-review'
  | 'locked'
  | 'transmitted'
  | 'correction'
  | 'terminal';

export const OASIS_PHASE_LABEL: Record<OasisPhase, string> = {
  authoring: 'Authoring',
  'qa-review': 'QA Review',
  locked: 'Locked',
  transmitted: 'Transmitted to CMS',
  correction: 'In Correction',
  terminal: 'Terminal',
};

export const OASIS_PHASE_DESCRIPTION: Record<OasisPhase, string> = {
  authoring: 'Draft & in-progress assessments not yet sent for QA.',
  'qa-review': 'Submitted, in QA review, approved and awaiting lock, or edits pending/declined.',
  locked: 'Locked and ready for transmission to iQIES.',
  transmitted: 'Sent to iQIES — awaiting, accepted, or rejected by CMS.',
  correction: 'Key-field or non-key correction in progress.',
  terminal: 'Do-not-send only — no further CMS submission.',
};

export const OASIS_PHASE_STATUSES: Record<OasisPhase, OasisAssessmentStatus[]> = {
  authoring: ['draft', 'in-progress'],
  'qa-review': ['submitted', 'in-qa', 'qa-approved', 'qa-edits-pending', 'qa-edits-declined'],
  locked: ['locked'],
  transmitted: ['sent', 'accepted', 'rejected'],
  correction: ['key-field-correction', 'non-key-field-correction', 'inactivated'],
  terminal: ['do-not-send'],
};

export const OASIS_PHASE_OPTIONS: ReadonlyArray<{
  id: OasisPhase;
  label: string;
}> = (Object.keys(OASIS_PHASE_LABEL) as OasisPhase[]).map((p) => ({
  id: p,
  label: OASIS_PHASE_LABEL[p],
}));

/** Inverse lookup: status → owning phase. Used to drive the per-row badge group. */
export const OASIS_STATUS_TO_PHASE: Record<OasisAssessmentStatus, OasisPhase> =
  (Object.entries(OASIS_PHASE_STATUSES) as Array<[OasisPhase, OasisAssessmentStatus[]]>)
    .reduce(
      (acc, [phase, statuses]) => {
        for (const s of statuses) acc[s] = phase;
        return acc;
      },
      {} as Record<OasisAssessmentStatus, OasisPhase>,
    );

/** Expand a set of selected phases into the union of their statuses. */
export function statusesForPhases(phases: OasisPhase[]): OasisAssessmentStatus[] {
  const set = new Set<OasisAssessmentStatus>();
  for (const p of phases) for (const s of OASIS_PHASE_STATUSES[p]) set.add(s);
  return [...set];
}
