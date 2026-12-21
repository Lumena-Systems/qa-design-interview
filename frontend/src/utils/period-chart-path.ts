import type { Period, PeriodChartSectionId } from '@/types';

export interface PeriodChartPathOptions {
  section?: PeriodChartSectionId;
  noteId?: string;
  audit?: string;
}

/** Period chart URL for a known period id. */
export function buildPeriodChartPath(
  episodeId: string,
  options?: PeriodChartPathOptions,
): string {
  const params = new URLSearchParams();
  if (options?.section) params.set('section', options.section);
  if (options?.noteId) params.set('note', options.noteId);
  if (options?.audit) params.set('audit', options.audit);
  const qs = params.toString();
  return `/app/clinical/periods/${episodeId}${qs ? `?${qs}` : ''}`;
}

/**
 * Visit Notes section of a referral's chart, via the legacy
 * `/app/clinical/:referralId` URL (PatientClinicalChartRedirect resolves the
 * active period). Falls back to the Periods console when no referral is in
 * hand yet (e.g. a new note before a patient is chosen).
 */
export function referralVisitNotesPath(referralId: string | undefined): string {
  return referralId ? `/app/clinical/${referralId}?section=visits` : '/app/clinical/periods';
}

/** Resolves the active (or latest) period chart URL for a referral. */
export function resolvePeriodChartPath(
  referralId: string,
  periods: Period[],
  options?: PeriodChartPathOptions,
): string | null {
  const forReferral = periods.filter((e) => e.referralId === referralId);
  if (forReferral.length === 0) return null;

  const period =
    forReferral.find((e) => e.status === 'active') ??
    forReferral.slice().sort((a, b) => b.episodeNumber - a.episodeNumber)[0];

  return buildPeriodChartPath(period.id, options);
}
