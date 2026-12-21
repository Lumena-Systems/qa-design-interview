import type { ClinicalTaskResponsiblePosition } from '@/types';

export const CLINICAL_TASK_RESPONSIBLE_FILTER_OPTIONS: ReadonlyArray<{
  id: ClinicalTaskResponsiblePosition;
  label: string;
}> = [
  { id: 'Clinical Management', label: 'Clinical Management' },
  { id: 'Medical Records', label: 'Medical Records' },
  { id: 'Coding Specialist', label: 'Coding Specialist' },
  { id: 'Intake Coordinator', label: 'Intake Coordinator' },
  { id: 'Scheduler', label: 'Scheduler' },
];

export type ClinicalTaskAgeBucket = 'today' | '1-4' | '5-9' | '10+';

export const CLINICAL_TASK_AGE_BUCKET_OPTIONS: ReadonlyArray<{
  id: ClinicalTaskAgeBucket;
  label: string;
}> = [
  { id: 'today', label: 'Today' },
  { id: '1-4', label: '1–4 days' },
  { id: '5-9', label: '5–9 days' },
  { id: '10+', label: '10+ days' },
];

export function clinicalTaskAgeBucket(ageDays: number): ClinicalTaskAgeBucket {
  if (ageDays === 0) return 'today';
  if (ageDays <= 4) return '1-4';
  if (ageDays <= 9) return '5-9';
  return '10+';
}

export function taskMatchesAgeBuckets(
  ageDays: number,
  buckets: ClinicalTaskAgeBucket[],
): boolean {
  if (buckets.length === 0) return true;
  return buckets.includes(clinicalTaskAgeBucket(ageDays));
}
