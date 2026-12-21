/**
 * Hospice billing value sets — the single cross-package definition shared by the
 * backend and the frontend (the frontend imports them as `@shared/hospice`; see
 * the `shared-constants` rule).
 *
 * Each constant mirrors its Prisma native enum
 * (backend/data-model/schema/_enums.prisma), which is the system source of
 * truth. Keep this module browser-safe (literals only, no Node or Prisma
 * imports) so the frontend can bundle it.
 */

/** Mirrors Prisma `HospiceLevelOfCare`. */
export const HOSPICE_LEVEL_OF_CARE_VALUES = ['RHC', 'CHC', 'GIP', 'IRC'] as const;

export type HospiceLevelOfCare = (typeof HOSPICE_LEVEL_OF_CARE_VALUES)[number];

/**
 * Mirrors Prisma `HospiceNoeStatus`. NOE lifecycle — the 5-day timely-filing
 * window runs from the election date; `Late` is accepted after day 5 (penalty
 * days are provider liability).
 */
export const HOSPICE_NOE_STATUS_VALUES = [
  'Pending',
  'Submitted',
  'Accepted',
  'Late',
  'Rejected',
] as const;

export type HospiceNoeStatus = (typeof HOSPICE_NOE_STATUS_VALUES)[number];

/**
 * Statuses a biller may file/refile to the MAC (mirrors applyNoeAction's
 * `submit` guard in hospiceNoeAutopilot.ts): Pending = file, Rejected = resubmit.
 */
export const NOE_SUBMITTABLE_STATUSES: ReadonlySet<HospiceNoeStatus> = new Set([
  'Pending',
  'Rejected',
]);

/**
 * Calendar days within which the MAC must accept a Notice of Election, measured
 * from the election date (42 CFR 418.24; CMS Pub 100-04 Ch.11 §20.1.1). Days
 * beyond this window are a non-recoverable provider liability.
 */
export const NOE_FILING_WINDOW_DAYS = 5;

/** Mirrors Prisma `HospiceClaimStatus` — monthly claim lifecycle. */
export const HOSPICE_CLAIM_STATUS_VALUES = [
  'Ready',
  'Hold',
  'Submitted',
  'Accepted',
  'Paid',
  'Rejected',
  'Void',
] as const;

export type HospiceClaimStatus = (typeof HOSPICE_CLAIM_STATUS_VALUES)[number];

/**
 * How an NOE was filed — backs the `HospiceNoe.submissionChannel` column (a
 * plain String, not a Prisma enum). `auto` = filed by the submission autopilot;
 * `manual` = filed by a biller override.
 */
export const HOSPICE_NOE_SUBMISSION_CHANNEL_VALUES = ['auto', 'manual'] as const;

export type HospiceNoeSubmissionChannel = (typeof HOSPICE_NOE_SUBMISSION_CHANNEL_VALUES)[number];

/**
 * NOE readiness gate — the regulatory prerequisites the submission autopilot
 * checks before auto-filing a Notice of Election. Each key matches a boolean
 * input column on `HospiceNoe`; an NOE is auto-submittable only when every
 * check passes. Failing checks become biller exceptions.
 */
export const HOSPICE_NOE_READINESS_ITEMS = [
  {
    key: 'electionStatementSigned',
    label: 'Election Statement signed',
    citation: '42 CFR 418.24(b)',
  },
  {
    key: 'attendingNpiOnFile',
    label: 'Attending physician NPI on file',
    citation: '42 CFR 418.24(c)',
  },
  {
    key: 'mbiVerified',
    label: 'Medicare eligibility (MBI) verified',
    citation: 'CMS Pub 100-04 Ch.11 §20.1',
  },
  {
    key: 'demographicsComplete',
    label: 'Patient demographics complete',
    citation: 'CMS Pub 100-04 Ch.11 §20.1.1',
  },
] as const;

export type HospiceNoeReadinessKey = (typeof HOSPICE_NOE_READINESS_ITEMS)[number]['key'];

/**
 * Calendar days before a 3rd+ benefit period begins within which a hospice
 * physician/NP must complete the face-to-face encounter (42 CFR 418.22(a)(4)).
 */
export const HOSPICE_F2F_WINDOW_DAYS = 30;

/**
 * Hospice inpatient aggregate cap: GIP + IRC days may not exceed this fraction
 * of total Medicare patient days (42 CFR 418.302(f); 418.309).
 */
export const HOSPICE_INPATIENT_CAP_PCT = 0.2;

/**
 * Billing-alert severity ladder. `high` = revenue is being forfeited or a claim
 * is blocked; `medium` = a deadline is approaching; `low` = informational risk.
 */
export const HOSPICE_BILLING_ALERT_SEVERITIES = ['high', 'medium', 'low'] as const;

export type HospiceBillingAlertSeverity = (typeof HOSPICE_BILLING_ALERT_SEVERITIES)[number];

/**
 * The hospice Medicare "billing gotchas" the alerts engine flags across the
 * revenue cycle (NOE → benefit period → monthly claim → annual cap). Each
 * category carries the controlling citation so the surfaced alert is auditable.
 */
export const HOSPICE_BILLING_ALERT_CATEGORIES = [
  {
    key: 'noe_timely',
    label: 'NOE timely filing',
    citation: 'CMS Pub 100-04 Ch.11 §20.1.1',
  },
  {
    key: 'notr',
    label: 'NOTR not filed',
    citation: '42 CFR 418.26(e)',
  },
  {
    key: 'readiness',
    label: 'NOE readiness gap',
    citation: '42 CFR 418.24',
  },
  {
    key: 'cti_recert',
    label: 'CTI / recertification',
    citation: '42 CFR 418.22',
  },
  {
    key: 'f2f',
    label: 'Face-to-face encounter',
    citation: '42 CFR 418.22(a)(4)',
  },
  {
    key: 'claim_scrub',
    label: 'Claim scrub gate',
    citation: 'CMS Pub 100-04 Ch.11 §30',
  },
  {
    key: 'sequential',
    label: 'Sequential billing',
    citation: 'CMS Pub 100-04 Ch.11 §90',
  },
  {
    key: 'cap',
    label: 'Aggregate / inpatient cap',
    citation: '42 CFR 418.309',
  },
] as const;

export type HospiceBillingAlertCategory =
  (typeof HOSPICE_BILLING_ALERT_CATEGORIES)[number]['key'];
