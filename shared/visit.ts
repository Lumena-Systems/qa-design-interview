/**
 * Visit value sets — the single cross-package definition shared by the backend
 * and the frontend (the frontend imports them as `@shared/visit`; see the
 * `shared-constants` rule).
 *
 * These are app-layer unions (visit type/status carry hyphens, so the columns
 * are String-typed and the app enforces the set), mirroring
 * `backend/src/types/visit.ts`. Keep this module browser-safe (literals only)
 * so the frontend can bundle it.
 */

export const CANONICAL_VISIT_STATUS_VALUES = [
  'requested',
  'scheduled',
  'in-progress',
  'completed',
  'verified',
  'missed',
  'cancelled',
] as const;

export type CanonicalVisitStatus = (typeof CANONICAL_VISIT_STATUS_VALUES)[number];

export const LEGACY_VISIT_STATUS_VALUES = [
  'recurring',
  'open',
  'accepted',
] as const;

export type LegacyVisitStatus = (typeof LEGACY_VISIT_STATUS_VALUES)[number];

export const VISIT_STATUS_VALUES = [
  ...CANONICAL_VISIT_STATUS_VALUES,
  ...LEGACY_VISIT_STATUS_VALUES,
] as const;

export type VisitStatus = (typeof VISIT_STATUS_VALUES)[number];

export const VISIT_CREATE_STATUS_VALUES = [
  'requested',
  'scheduled',
  'recurring',
  'open',
] as const satisfies readonly VisitStatus[];

export const VISIT_PATCH_STATUS_VALUES = [
  'requested',
  'scheduled',
  'in-progress',
  'verified',
  'missed',
  'cancelled',
  'recurring',
] as const satisfies readonly VisitStatus[];

export const DISPATCH_STATUS_VALUES = ['offered', 'accepted', 'declined'] as const;

export type DispatchStatus = (typeof DISPATCH_STATUS_VALUES)[number];

export const PATIENT_CONFIRMATION_CHANNEL_VALUES = [
  'phone',
  'sms',
  'portal',
  'in-person',
  'interpreter-line',
] as const;

export type PatientConfirmationChannel = (typeof PATIENT_CONFIRMATION_CHANNEL_VALUES)[number];

export const VISIT_TYPE_VALUES = [
  'SOC',
  'ROC',
  'Recert',
  'PRN',
  'SN-Visit',
  'PT-Eval',
  'PT-Visit',
  'PT-Discharge',
  'OT-Eval',
  'OT-Visit',
  'ST-Eval',
  'ST-Visit',
  'HHA-Visit',
  'MSW-Visit',
  'Discharge',
  'Transfer',
  'NVA',
] as const;

export type VisitType = (typeof VISIT_TYPE_VALUES)[number];

export const CREDENTIAL_VALUES = [
  'RN',
  'LVN',
  'LPN',
  'MD',
  'PA',
  'MSW',
  'PT',
  'PTA',
  'OT',
  'COTA',
  'SLP',
  'HHA',
] as const;

export type Credential = (typeof CREDENTIAL_VALUES)[number];

/** Visit statuses that permit field edits (PATCH /visits/:id). */
export const EDITABLE_VISIT_STATUSES: ReadonlySet<VisitStatus> = new Set<VisitStatus>([
  'scheduled',
  'in-progress',
  // TECH_DEBT: Remove once LUM-440 migrates legacy recurrence data to the recurrence/series/template model.
  'recurring',
]);

/** Scheduled / recurring / in-progress may toggle the recurring flag alongside field edits. */
export const SCHEDULING_RECURRING_STATUSES: ReadonlySet<VisitStatus> = new Set<VisitStatus>([
  'scheduled',
  // TECH_DEBT: Remove once LUM-440 migrates legacy recurrence data to the recurrence/series/template model.
  'recurring',
  'in-progress',
]);

/** Visits that may be removed from the schedule (logical cancel, not physical delete). */
export const DELETABLE_VISIT_STATUSES: ReadonlySet<VisitStatus> = new Set<VisitStatus>([
  'scheduled',
  'in-progress',
  // TECH_DEBT: Remove once LUM-440 migrates legacy recurrence data to the recurrence/series/template model.
  'recurring',
]);
