/**
 * Survey-readiness binder contract (`@shared/qa-binder`) — the SOM Appendix M
 * entrance-conference document list, generated on demand: census with level
 * of care, IDG review minutes, and the PHI-redacted QA activity trail (the
 * §418.58 QAPI evidence). Snapshots persist immutably (SurveyBinderSnapshot):
 * survey defensibility favors "what we handed the surveyor" over a live view.
 */

import type { AuditAction } from './audit.js';

export interface BinderCensusRow {
  referralId: string;
  patientName: string;
  patientMrn: string;
  branch: string;
  serviceLine: string;
  /** GIP if a GIP day line landed in the last 7 days, else RHC — demo simplification. */
  levelOfCare: 'GIP' | 'RHC';
  benefitPeriodNumber: number | null;
  electionDate: string;
}

export interface BinderIdgRow {
  referralId: string;
  patientName: string;
  lastReviewedAt: string;
  nextDueAt: string;
}

/** One PHI-redacted QA action from the append-only audit log. */
export interface BinderQapiEntry {
  occurredAt: string;
  actorUserId: string;
  /** Staff display name when the actor id resolves to a Staff row; null otherwise. */
  actorName: string | null;
  action: AuditAction;
  /** Stays string: the AuditResourceType union lives in backend-only types/. */
  resourceType: string;
  resourceId: string;
}

export interface BinderAuditSummary {
  openAudits: number;
  signedOffLast90Days: number;
  openHighFindings: number;
}

export interface SurveyBinder {
  generatedAt: string;
  census: BinderCensusRow[];
  idgReviews: BinderIdgRow[];
  qapiActivity: BinderQapiEntry[];
  auditSummary: BinderAuditSummary;
}

export interface BinderSnapshotListItem {
  id: string;
  generatedAt: string;
  generatedBy: string;
}
