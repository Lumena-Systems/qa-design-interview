/**
 * QA reporting contract (`@shared/qa-reports`) — the EOD digest, monthly
 * population rollup, and repeat-finding analytics the customer hand-builds
 * today (spec open question 5). All three are pure views over rows clusters
 * 1–3 already produce; nothing here is persisted. Per-clinician attribution
 * is a fast-follow — findings carry no clinician identity yet, so the v1
 * QAPI repeat signal (§418.58) is per chart per check.
 */

import type { AuditCheckId, AuditRail } from './qa-chart-audit.js';
import type { ComplianceRow } from './qa-compliance.js';
import type { FindingSeverity } from './qa-policy.js';

/** Highest-ranked at-risk clock rows surfaced in the digest. */
export const DIGEST_TOP_ROW_LIMIT = 5;

export interface EodDigest {
  date: string;
  clocks: {
    overdue: number;
    /** Of the overdue rows, those whose deadline passed yesterday — today is
     * their first overdue day. The digest's "what changed" signal: historical
     * clock-state snapshots don't exist, but this is derivable honestly. */
    newlyOverdue: number;
    dueWithin2Days: number;
    /** Top at-risk rows in console rank order (already consequence-ranked). */
    topRows: ComplianceRow[];
  };
  audits: {
    openAudits: number;
    /** Open audits with an unmitigated gatesBilling failure. */
    blockedCharts: number;
    openHighFindings: number;
    openMidFindings: number;
  };
  activity: {
    mitigationsToday: number;
    mitigationsYesterday: number;
    signOffsToday: number;
    signOffsYesterday: number;
  };
  /** Worst late deadlines, worst-first, max 5 — feeds the briefing lede + At-risk list. */
  atRisk: Array<{ patientLast: string | null; requirement: string; daysLeft: number; lane: string }>;
  /** ComplianceDri escalations created during the digest day. */
  escalationsToday: number;
}

export interface MonthlyRollupRow {
  checkId: AuditCheckId;
  label: string;
  rail: AuditRail;
  severity: FindingSeverity;
  /** fail + not mitigated across audits opened in the month. */
  openFails: number;
  /** fail + mitigated — corrected through the QA loop. */
  mitigatedFails: number;
}

export interface MonthlyBranchRow {
  branch: string;
  openFails: number;
  /** Corrected through the QA loop — without it, a fully-mitigated branch
   * would read as a clean month. */
  mitigatedFails: number;
  /** Unmitigated high-severity failures. */
  highFails: number;
}

export interface MonthlyRollup {
  /** YYYY-MM. */
  month: string;
  auditsOpened: number;
  auditsSignedOff: number;
  findings: MonthlyRollupRow[];
  byBranch: MonthlyBranchRow[];
}

export interface RepeatFindingRow {
  checkId: AuditCheckId;
  label: string;
  rail: AuditRail;
  severity: FindingSeverity;
  /** (audit, check) failures across all audits, mitigated or not. */
  totalFails: number;
  chartsAffected: number;
  /** Charts where this check failed on two or more audits. */
  repeatCharts: number;
  /** repeatCharts / chartsAffected, rounded to 3 dp. */
  repeatRate: number;
}

export interface RepeatFindingAnalytics {
  auditsAnalyzed: number;
  rows: RepeatFindingRow[];
}
