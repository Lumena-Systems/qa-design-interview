/**
 * Service line — the single cross-package definition of the patient/referral
 * `serviceLine` value set, shared by the backend and the frontend (the frontend
 * imports it as `@shared/service-line`; see the `shared-constants` rule).
 *
 * Mirrors the Prisma `ServiceLine` enum
 * (backend/data-model/schema/_enums.prisma), which is the system source of
 * truth. These are the no-space identifiers persisted on the record; the agency
 * branch/facility "Home Health" display labels (`agency-branches.ts`) are a
 * separate frontend-only concept and are deliberately not folded in here.
 * Derive every union, Zod enum, and option list from this constant. Keep this
 * module browser-safe (literals only) so the frontend can bundle it.
 */
export const SERVICE_LINE_VALUES = ['HomeHealth', 'Hospice', 'HomeCare'] as const;

export type ServiceLine = (typeof SERVICE_LINE_VALUES)[number];
