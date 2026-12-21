/**
 * Patient type — the single cross-package definition of the referral
 * `patientType` value set, shared by the backend and the frontend (the frontend
 * imports it as `@shared/patient-type`; see the `shared-constants` rule).
 *
 * Mirrors the Prisma `PatientType` enum
 * (backend/data-model/schema/_enums.prisma), which is the system source of
 * truth. `NewReferral` is a fresh intake, `Transition` a transfer of an existing
 * patient between service lines/agencies, `CCD` a continuity-of-care document
 * import. Keep this module browser-safe (literals only) so the frontend can
 * bundle it.
 */
export const PATIENT_TYPE_VALUES = ['NewReferral', 'Transition', 'CCD'] as const;

export type PatientType = (typeof PATIENT_TYPE_VALUES)[number];
