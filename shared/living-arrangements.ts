/**
 * Patient living-arrangement code set — the living-arrangement axis of OASIS-E2
 * M1100. This app models only that axis, not M1100's full 15-code "× availability
 * of assistance" matrix. The single cross-package definition, shared by the
 * backend (which owns the patient write path and allowlists `livingArrangements`)
 * and the frontend (imported as `@shared/living-arrangements`; see the
 * `shared-constants` rule). Display labels are a frontend concern.
 *
 * Keep this module browser-safe (literals only, no Node or Prisma imports) so
 * the frontend can bundle it.
 */
export const LIVING_ARRANGEMENT_VALUES = [
  'Alone',
  'WithSpouseOrPartner',
  'WithOtherFamilyMember',
  'WithFriend',
  'WithPaidHelp',
  'WithOther',
  'Unknown',
] as const;

export type LivingArrangements = (typeof LIVING_ARRANGEMENT_VALUES)[number];
