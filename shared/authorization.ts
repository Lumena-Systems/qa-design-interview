/**
 * Authorization value sets — the single cross-package definition shared by the
 * backend and the frontend (the frontend imports them as `@shared/authorization`;
 * see the `shared-constants` rule).
 *
 * App-layer unions (no Prisma enum — authorizations live in the referral
 * `extrasJson`), agreed on by both tiers: the auth `type`, lifecycle `status`,
 * `unitType`, `frequency`, and payer `verificationMethod`. Keep this module
 * browser-safe (literals only) so the frontend can bundle it; derive every Zod
 * enum and option list from these arrays.
 */

export const AUTHORIZATION_TYPE_VALUES = ['Initial', 'Continued', 'Extension'] as const;

export type AuthorizationType = (typeof AUTHORIZATION_TYPE_VALUES)[number];

export const AUTHORIZATION_STATUS_VALUES = ['Pending', 'Active', 'Denied'] as const;

export type AuthorizationStatus = (typeof AUTHORIZATION_STATUS_VALUES)[number];

export const AUTHORIZATION_UNIT_TYPE_VALUES = [
  'PerVisit',
  'PerHour',
  'Per15Min',
  'PerDay',
  'PerEpisode',
] as const;

export type AuthorizationUnitType = (typeof AUTHORIZATION_UNIT_TYPE_VALUES)[number];

export const AUTHORIZATION_FREQUENCY_VALUES = [
  'PerWeek',
  'PerMonth',
  'PerEpisode',
  'Other',
] as const;

export type AuthorizationFrequency = (typeof AUTHORIZATION_FREQUENCY_VALUES)[number];

export const AUTHORIZATION_VERIFICATION_METHOD_VALUES = [
  'Phone',
  'PayerPortal',
  'Fax',
  'EDI278',
] as const;

export type AuthorizationVerificationMethod =
  (typeof AUTHORIZATION_VERIFICATION_METHOD_VALUES)[number];
