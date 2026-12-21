/**
 * QA value sets — the single cross-package definition shared by the backend
 * and the frontend (`@shared/qa`; see the shared-constants rule). Native enum
 * mirrors track backend/data-model/schema/_enums.prisma; HOPE status/timepoint
 * types re-export the shared HOPE contract. Browser-safe (literals only).
 */

import { addDaysIso } from './dates.js';
import { HOPE_ASSESSMENT_STATUS_VALUES, HOPE_TIMEPOINT_VALUES } from './hope-assessment.js';
import type { HopeAssessmentStatus, HopeTimepoint } from './hope-assessment.js';

export { HOPE_ASSESSMENT_STATUS_VALUES, HOPE_TIMEPOINT_VALUES };
export type { HopeAssessmentStatus, HopeTimepoint };

/** Legally distinct consequence lanes: payment holds ≠ survey deficiencies ≠ APU cuts. */
export const CONSEQUENCE_LANE_VALUES = ['payment', 'survey', 'apu'] as const;

export type ConsequenceLane = (typeof CONSEQUENCE_LANE_VALUES)[number];

export const URGENCY_BAND_VALUES = [
  'overdue',
  'due_2_days',
  'due_7_days',
  'upcoming',
  'waiting',
] as const;

export type UrgencyBand = (typeof URGENCY_BAND_VALUES)[number];

export function bandForDaysLeft(daysLeft: number | null): UrgencyBand {
  if (daysLeft === null) return 'waiting';
  if (daysLeft < 0) return 'overdue';
  if (daysLeft <= 2) return 'due_2_days';
  if (daysLeft <= 7) return 'due_7_days';
  return 'upcoming';
}

export const ADR_CONTRACTOR_VALUES = ['mac', 'rac', 'smrc', 'cert', 'upic'] as const;
export type AdrContractor = (typeof ADR_CONTRACTOR_VALUES)[number];

export const ADR_STAGE_VALUES = [
  'intake',
  'packet_review',
  'verification',
  'approved',
  'submitted',
] as const;
export type AdrStage = (typeof ADR_STAGE_VALUES)[number];

/** Mirrors Prisma `ChartAuditKind`. */
export const CHART_AUDIT_KIND_VALUES = [
  'active',
  'discharge',
  'gip',
  'admission',
  'recert',
  'long_stay',
] as const;

export type ChartAuditKind = (typeof CHART_AUDIT_KIND_VALUES)[number];

/** Mirrors Prisma `ChartAuditTier`. */
export const CHART_AUDIT_TIER_VALUES = ['line_qa', 'manager_review', 'executive_audit'] as const;

export type ChartAuditTier = (typeof CHART_AUDIT_TIER_VALUES)[number];

/** Mirrors Prisma `ChartAuditStatus`. */
export const CHART_AUDIT_STATUS_VALUES = ['open', 'signed_off'] as const;

export type ChartAuditStatus = (typeof CHART_AUDIT_STATUS_VALUES)[number];

export const ADR_RESPONSE_DAYS: Record<AdrContractor, number> = {
  mac: 45,
  rac: 45,
  smrc: 45,
  cert: 45,
  upic: 30,
};

export function adrDueDate(contractor: AdrContractor, receivedAt: string): string {
  return addDaysIso(receivedAt, ADR_RESPONSE_DAYS[contractor]);
}

const QUARTER_CLOSES: ReadonlyArray<{ month: number; quarter: number; yearOffset: number }> = [
  { month: 2, quarter: 3, yearOffset: -1 },
  { month: 5, quarter: 4, yearOffset: -1 },
  { month: 8, quarter: 1, yearOffset: 0 },
  { month: 10, quarter: 2, yearOffset: 0 },
];

const QUARTER_CLOSE_DAY = 16;

export interface ReviewAndCorrectWindow {
  dataQuarter: string;
  closesOn: string;
}

function closeFor(year: number, entry: (typeof QUARTER_CLOSES)[number]): ReviewAndCorrectWindow {
  const month = String(entry.month).padStart(2, '0');
  return {
    dataQuarter: `${year + entry.yearOffset}-Q${entry.quarter}`,
    closesOn: `${year}-${month}-${QUARTER_CLOSE_DAY}`,
  };
}

export function nextQuarterClose(reference: string): ReviewAndCorrectWindow {
  const year = Number(reference.slice(0, 4));
  for (const candidateYear of [year, year + 1]) {
    for (const entry of QUARTER_CLOSES) {
      const close = closeFor(candidateYear, entry);
      if (close.closesOn >= reference) return close;
    }
  }
  throw new Error(`no quarter close found after ${reference}`);
}

const QUARTER_END_BY_NUMBER: Record<string, string> = {
  '1': '03-31',
  '2': '06-30',
  '3': '09-30',
  '4': '12-31',
};

function quarterEnd(dataQuarter: string): string {
  const [year = '', quarter = ''] = dataQuarter.split('-Q');
  const lastDay = QUARTER_END_BY_NUMBER[quarter];
  if (!lastDay) throw new Error(`invalid data quarter: ${dataQuarter}`);
  return `${year}-${lastDay}`;
}

export function openReviewAndCorrectWindows(reference: string): ReviewAndCorrectWindow[] {
  const year = Number(reference.slice(0, 4));
  const windows: ReviewAndCorrectWindow[] = [];
  for (const candidateYear of [year, year + 1]) {
    for (const entry of QUARTER_CLOSES) {
      const close = closeFor(candidateYear, entry);
      if (close.closesOn >= reference && quarterEnd(close.dataQuarter) < reference) {
        windows.push(close);
      }
    }
  }
  return windows;
}

// ── Agency-policy defaults ───────────────────────────────────────────────────

/** Documentation timeliness window — agency policy, NOT regulation (spec §9.3). */
export const DOCUMENTATION_TIMELINESS_DEFAULT_DAYS = 7;

export const PENDING_SIGNATURE_DEFAULT_BUSINESS_DAYS = 2;

export const IDG_REVIEW_MAX_DAYS = 15;

export const EXECUTIVE_SAMPLING_DEFAULT = {
  strategy: 'random',
  rate: 0.1,
  window: { kind: 'calendar_month' },
} as const;

/** Demo default for the GIP→RHC repricing delta per unjustified day (0656→0651,
 * MCPM Ch. 11 §100.2): ≈ $1,110 GIP − $225 RHC per diem. Display/ranking only. */
export const GIP_RHC_DAILY_DELTA_DEMO_USD = 885;
