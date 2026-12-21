/**
 * Patient lifecycle status — the single cross-package definition of the referral
 * status value set and its transition rules, shared by the backend and the
 * frontend (the frontend imports it as `@shared/referral-status`; see the
 * `shared-constants` rule).
 *
 * Mirrors the Prisma `ReferralStatus` enum
 * (backend/data-model/schema/_enums.prisma), which is the system source of truth.
 * `Pending` is the intake / "Referred" state; a referral is accepted to
 * `PendingAdmission`, then `Active` once the start-of-care visit completes.
 * `OnHold` / `Hospitalized` suspend an active patient who is expected to resume;
 * `Discharged` / `NonAdmit` / `Deceased` are terminal (a readmission is a new
 * referral pointing at the same patient).
 *
 * Keep this module browser-safe (literals only, no Node or Prisma imports) so the
 * frontend can bundle it. Derive every transition map, option list, and guard
 * from this module — never re-list the values.
 */
export const REFERRAL_STATUSES = [
  'Pending',
  'PendingAdmission',
  'Active',
  'OnHold',
  'Hospitalized',
  'Discharged',
  'NonAdmit',
  'Deceased',
] as const;

export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];

/** Allowed status transitions. Terminal states have no outgoing transitions. */
export const STATUS_TRANSITIONS: Record<ReferralStatus, readonly ReferralStatus[]> = {
  Pending: ['PendingAdmission', 'Active', 'NonAdmit'],
  PendingAdmission: ['Active', 'NonAdmit', 'OnHold'],
  Active: ['OnHold', 'Hospitalized', 'Discharged', 'Deceased'],
  OnHold: ['Active', 'Discharged', 'Deceased'],
  Hospitalized: ['Active', 'Discharged', 'Deceased'],
  Discharged: [],
  NonAdmit: [],
  Deceased: [],
};

/**
 * Transitions that must carry a reason. These are the clinically significant
 * exits and suspensions, where the audit trail needs to record *why* the
 * patient's status changed, not just that it did.
 */
export const STATUS_CHANGE_REQUIRES_REASON: ReadonlySet<ReferralStatus> = new Set<ReferralStatus>([
  'NonAdmit',
  'OnHold',
  'Hospitalized',
  'Discharged',
  'Deceased',
]);

export function isReferralStatus(value: unknown): value is ReferralStatus {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(STATUS_TRANSITIONS, value);
}

/** Whether `from → to` is a permitted status transition. A no-op is not. */
export function canTransition(from: ReferralStatus, to: ReferralStatus): boolean {
  return STATUS_TRANSITIONS[from].includes(to);
}
