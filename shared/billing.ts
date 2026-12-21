/**
 * Billing claim value sets — the single cross-package definition shared by the
 * backend and the frontend (the frontend imports them as `@shared/billing`; see
 * the `shared-constants` rule).
 *
 * Each constant mirrors its Prisma native enum
 * (backend/data-model/schema/_enums.prisma), which is the system source of
 * truth. Derive every Zod enum, option list, and status-meta map from these
 * arrays — never re-list the values. Keep this module browser-safe (literals
 * only, no Node or Prisma imports) so the frontend can bundle it.
 */

/** Mirrors Prisma `ClaimBillType`. */
export const CLAIM_BILL_TYPE_VALUES = ['NOA', 'Final', 'PerVisit', 'Adjustment', 'Cancel'] as const;

export type ClaimBillType = (typeof CLAIM_BILL_TYPE_VALUES)[number];

/** Mirrors Prisma `ClaimStatus`. */
export const CLAIM_STATUS_VALUES = [
  'Ready',
  'Hold',
  'Submitted',
  'Accepted',
  'Rejected',
  'Paid',
  'Cancelled',
] as const;

export type ClaimStatus = (typeof CLAIM_STATUS_VALUES)[number];

/** Mirrors Prisma `ChargeStatus`. */
export const CHARGE_STATUS_VALUES = ['Unbilled', 'Billed', 'Voided'] as const;

export type ChargeStatus = (typeof CHARGE_STATUS_VALUES)[number];

/** Mirrors Prisma `DepositStatus`. */
export const DEPOSIT_STATUS_VALUES = ['Open', 'Posted'] as const;

export type DepositStatus = (typeof DEPOSIT_STATUS_VALUES)[number];

/**
 * Mirrors Prisma `ClaimListPosition` — how a payor source is listed on the
 * claim (the referral payor-source `listOnClaimAs` field).
 */
export const CLAIM_LIST_POSITION_VALUES = ['PRIMARY', 'SECONDARY', 'INFORMATIONAL_ONLY'] as const;

export type ClaimListPosition = (typeof CLAIM_LIST_POSITION_VALUES)[number];
