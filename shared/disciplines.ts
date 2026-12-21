/**
 * Clinical discipline value sets — the single cross-package definition shared by
 * the backend and the frontend (the frontend imports them as `@shared/disciplines`;
 * see the `shared-constants` rule).
 *
 * `DISCIPLINE_VALUES` is the full set carried on a visit (matches the backend
 * `Discipline` type); `UTILIZATION_DISCIPLINES` is the authorization
 * utilization breakdown (no `Other`); `THERAPY_DISCIPLINES` are the three
 * therapy disciplines covered by the reassessment workflow.
 * `DISCIPLINE_SERVICE_TOKENS` maps a discipline code to the service-description
 * tokens used to match visits against authorization records. Keep this module
 * browser-safe (literals only) so the frontend can bundle it.
 */

/** Full set of disciplines a visit can carry. */
export const DISCIPLINE_VALUES = ['SN', 'PT', 'OT', 'ST', 'MSW', 'HHA', 'Other'] as const;

export type Discipline = (typeof DISCIPLINE_VALUES)[number];

/** Disciplines tracked in the authorization utilization breakdown (no `Other`). */
export const UTILIZATION_DISCIPLINES = ['SN', 'PT', 'OT', 'ST', 'MSW', 'HHA'] as const;

export type UtilizationDiscipline = (typeof UTILIZATION_DISCIPLINES)[number];

/** Therapy disciplines covered by the therapy reassessment workflow. */
export const THERAPY_DISCIPLINES = ['PT', 'OT', 'ST'] as const;

export type TherapyDisciplineCode = (typeof THERAPY_DISCIPLINES)[number];

/**
 * Maps a discipline code to the service-description tokens that may appear in
 * `authorizedServices`. Used to match visits against authorization records.
 */
export const DISCIPLINE_SERVICE_TOKENS: Record<string, string[]> = {
  SN: ['SKILLED NURSING', 'SN', 'NURSING'],
  PT: ['PHYSICAL THERAPY', 'PT'],
  OT: ['OCCUPATIONAL THERAPY', 'OT'],
  ST: ['SPEECH THERAPY', 'ST', 'SPEECH'],
  MSW: ['MEDICAL SOCIAL WORKER', 'MSW', 'SOCIAL WORK'],
  HHA: ['HOME HEALTH AIDE', 'HHA', 'AIDE'],
};
