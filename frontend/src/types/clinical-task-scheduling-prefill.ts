/** Opens Schedule Visit on the Scheduling tab with these defaults. */
export interface ClinicalTaskSchedulingPrefill {
  referralId: string;
  episodeId?: string;
  visitType?: string;
  discipline?: string;
  startAt?: string;
  endAt?: string;
  visitId?: string;
}
