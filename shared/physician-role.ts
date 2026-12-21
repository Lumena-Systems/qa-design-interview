/**
 * Provider role on a referral period — the single cross-package definition of
 * the physician `role` value set, shared by the backend and the frontend (the
 * frontend imports it as `@shared/physician-role`; see the `shared-constants`
 * rule).
 *
 * Mirrors the Prisma `PhysicianRole` enum
 * (backend/data-model/schema/_enums.prisma), which is the system source of truth.
 * `Attending` is the certifying signer of the CMS-485 (Locator 27) and the
 * attending provider for the period per 42 CFR §424.22 (NPI → OASIS M0018,
 * UB-04 FL76); `Referring` is the source provider; `Other` is any additional
 * provider on the period. Derive every union, Zod enum, and option list from
 * this constant — never re-list the values.
 *
 * Keep this module browser-safe (literals only, no Node or Prisma imports) so the
 * frontend can bundle it.
 */
export const PHYSICIAN_ROLE_VALUES = ['Attending', 'Referring', 'Other'] as const;

export type PhysicianRole = (typeof PHYSICIAN_ROLE_VALUES)[number];
