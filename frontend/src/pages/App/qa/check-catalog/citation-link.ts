import { buildPeriodChartPath } from '@/utils/period-chart-path';

import type { PeriodChartSectionId } from '@/types';

const SECTION_LABELS: Record<string, string> = {
  visits: 'Visit Notes',
  medications: 'Medications',
  'plan-of-care': 'Plan of Care',
  'face-to-face': 'Face-to-Face',
  diagnoses: 'Diagnoses',
  orders: 'Orders',
  oasis: 'OASIS',
  'signature-forms': 'Signature Forms',
  'coordination-notes': 'Coordination Notes',
  hospitalizations: 'Hospitalizations',
  allergies: 'Allergies',
  physicians: 'Physicians',
  'vital-signs': 'Vital Signs',
  'wound-care': 'Wound Care',
};

export function sectionLabel(section: string): string {
  return SECTION_LABELS[section] ?? section;
}

/** Deep-link to the cited section of the period chart, or the referral chart redirect if no episode is known. */
export function citationHref(
  section: string,
  episodeId: string | null,
  referralId: string,
): string {
  if (episodeId) {
    return buildPeriodChartPath(episodeId, { section: section as PeriodChartSectionId });
  }
  return `/app/clinical/${referralId}`;
}
