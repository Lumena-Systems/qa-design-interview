/**
 * HOPE→iQIES reconciliation contract — the single cross-package definition
 * (`@shared/qa-hope-recon`). iQIES has no API (CMS HOPE FAQs Q30): acceptance
 * is confirmed by a human off the Final Validation Report, so the worklist is
 * "exported but not yet confirmed accepted" — a shrinking list. The rolling
 * HQRP score is computed continuously against the 90% / 4-point-APU cliff
 * (42 CFR §418.312(j)). Browser-safe (literals + pure functions only).
 */

import { addDaysIso } from './dates.js';
import type { HopeTimepoint, ReviewAndCorrectWindow, UrgencyBand } from './qa.js';

/** ≥90% of records timely or a 4-point APU cut (42 CFR §418.312(j)). */
export const HQRP_TIMELINESS_THRESHOLD = 0.9;

/** Rolling lookback for the continuously-computed compliance score. */
export const HQRP_ROLLING_WINDOW_DAYS = 365;

export interface HopeReconRow {
  id: string;
  timepoint: HopeTimepoint;
  patientName: string;
  patientMrn: string;
  referralId: string;
  /** Patients-module id for chart links; null for legacy referrals without patient linking. */
  patientId: string | null;
  branch: string;
  exportedAt: string;
  submissionDeadline: string;
  daysLeft: number;
  band: UrgencyBand;
}

export interface HqrpScore {
  windowStart: string;
  windowEnd: string;
  /** Records whose submission deadline has passed inside the window. */
  totalDue: number;
  /** Of those, accepted on or before their deadline. */
  timely: number;
  /** timely / totalDue rounded to 3 dp; null when nothing has come due. */
  score: number | null;
  /** Additional late records absorbable while staying ≥ the 90% threshold. */
  lateRecordsToCliff: number;
  belowCliff: boolean;
}

export interface HopeReconciliation {
  worklist: HopeReconRow[];
  score: HqrpScore;
  /** Quarters ended but not yet closed (16th of Feb/May/Aug/Oct). */
  reviewAndCorrect: ReviewAndCorrectWindow[];
}

export interface HqrpRecord {
  submissionDeadline: string;
  acceptedAt: string | null;
}

/**
 * iQIES acceptance runs 30 days from the EVENT date — A0220 admission
 * (election date), Z0350 HUV / A0270 discharge (visit date) — not record
 * completion or window close (HOPE Guidance Manual Ch. 3 §3.3.2).
 */
export function hopeSubmissionDeadline(
  timepoint: HopeTimepoint,
  electionDate: string,
  visitDate: string,
): string {
  return addDaysIso(timepoint === 'admission' ? electionDate : visitDate, 30);
}

/**
 * Rolling HQRP timeliness score. A record is "due" once its deadline passes
 * (window: deadline within the last 365 days, exclusive of the boundary day);
 * a never-completed assessment whose deadline passed counts against the
 * score — missed is worse than late.
 */
export function hqrpRollingScore(records: HqrpRecord[], referenceDate: string): HqrpScore {
  const windowStart = addDaysIso(referenceDate, -HQRP_ROLLING_WINDOW_DAYS);
  const due = records.filter(
    (record) => record.submissionDeadline <= referenceDate && record.submissionDeadline > windowStart,
  );
  const timely = due.filter(
    (record) => record.acceptedAt !== null && record.acceptedAt <= record.submissionDeadline,
  ).length;
  // belowCliff compares the RAW ratio: a true 0.8999 rounds to a displayed
  // 0.900 but is still a regulatory miss — the warning must not round away.
  const ratio = due.length === 0 ? null : timely / due.length;
  return {
    windowStart,
    windowEnd: referenceDate,
    totalDue: due.length,
    timely,
    score: ratio === null ? null : Math.round(ratio * 1000) / 1000,
    // Largest k with timely/(due+k) ≥ 0.9, integer math: k = floor(10·timely/9) − due.
    lateRecordsToCliff: due.length === 0 ? 0 : Math.max(0, Math.floor((timely * 10) / 9) - due.length),
    belowCliff: ratio !== null && ratio < HQRP_TIMELINESS_THRESHOLD,
  };
}
