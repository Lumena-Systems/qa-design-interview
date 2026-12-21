// backend/src/shared/qa-review.ts
/**
 * Review-mode value sets — the single cross-package definition shared by the
 * backend and the frontend (`@shared/qa-review`; see the shared-constants
 * rule). Anchors address chart elements for ad-hoc findings; adjudications
 * are the auditor's verdict on each instrument element. Browser-safe
 * literals only.
 */

import type { AuditFinding, AuditRail } from './qa-chart-audit.js';
import type { ActionableSeverity } from './qa-finding-severity.js';

/** Chart surfaces an ad-hoc finding can pin to. 'general' anchors to the chart itself (artifactId = referralId). */
export const REVIEW_ARTIFACT_TYPE_VALUES = [
  'visit-note',
  'visit',
  'plan-of-care',
  'medication',
  'benefit-period',
  'hope-assessment',
  'signature-form',
  'order',
  'general',
] as const;

export type ReviewArtifactType = (typeof REVIEW_ARTIFACT_TYPE_VALUES)[number];

export interface ReviewAnchor {
  artifactType: ReviewArtifactType;
  artifactId: string;
  /** Template section / pseudo-section id where the artifact has sections (visit notes); undefined = the artifact row. */
  sectionId?: string | null;
}

/** Map key for grouping findings by anchor — `${type}:${id}:${sectionId ?? ''}`. */
export function reviewAnchorKey(anchor: ReviewAnchor): string {
  return `${anchor.artifactType}:${anchor.artifactId}:${anchor.sectionId ?? ''}`;
}

/** Auditor verdict on one instrument element. 'pending' lives only on the computed finding, never in the overlay. */
export const ADJUDICATION_VALUES = ['confirmed', 'overridden', 'na'] as const;

export type Adjudication = (typeof ADJUDICATION_VALUES)[number];

/**
 * Wire verb the adjudication endpoint accepts: the three committing verdicts
 * plus 'pending' — a true RESET that deletes the overlay entry so the finding
 * reverts to its machine verdict (status + reason cleared). 'pending' never
 * persists into the overlay; it is the absence of one.
 */
export const ADJUDICATION_ACTION_VALUES = ['confirmed', 'overridden', 'na', 'pending'] as const;

export type AdjudicationAction = (typeof ADJUDICATION_ACTION_VALUES)[number];

export const ADJUDICATION_LABEL: Record<Adjudication | 'pending', string> = {
  pending: 'Awaiting adjudication',
  confirmed: 'Confirmed',
  overridden: 'Overridden',
  na: 'N/A',
};

/** One ad-hoc finding raised during a review (API shape; persisted in AuditReviewFinding). */
export interface ReviewFindingItem {
  id: string;
  auditId: string;
  /** Display number — the QA·n badge. Monotonic per audit. */
  seq: number;
  artifactType: ReviewArtifactType;
  artifactId: string;
  sectionId: string | null;
  /**
   * The reviewer's billing gate for this ad-hoc finding — the same
   * advisory/holds-billing language as deterministic checks and LLM judges
   * (replaces the old high/mid severity). A `holds_billing` finding holds the
   * claim exactly like a non-advisory check.
   */
  gate: ActionableSeverity;
  comment: string;
  /** Optional link to the instrument element this finding evidences. */
  linkedCheckId: string | null;
  raisedBy: string;
  raisedAt: string;
  /** Chart-side read only: anchored artifact changed after the audit was submitted. Always false in review mode. */
  outdated: boolean;
}

/**
 * A judge finding the QA reviewer CONFIRMED on a submitted agent audit, projected
 * for the clinician chart view. The clinician addresses these alongside the
 * human-raised QA·n pins. Dismissed (na) findings never reach here.
 */
export interface ConfirmedFinding {
  auditId: string;
  checkId: string;
  label: string;
  detail: string;
  rail: AuditRail;
  /** advisory | holds_billing — same gate language as pins and deterministic checks. */
  gate: ActionableSeverity;
  /** Chart-section anchor when the check declares one (targetSection); null = chart-level. */
  anchor: string | null;
}

/** Chart-side read: submitted-audit findings for one referral, plus audit context for the banner. */
export interface ChartReviewFindings {
  referralId: string;
  audits: Array<{
    auditId: string;
    kind: string;
    signedOffAt: string;
    signedOffBy: string;
  }>;
  /** Human-raised QA·n pins. */
  findings: ReviewFindingItem[];
  /** Confirmed agent judge findings from submitted agent audits. */
  confirmedFindings: ConfirmedFinding[];
}

/**
 * Worksheet running score: effective passes over adjudicated pass/fail
 * elements. N/A'd and machine-na elements never enter the denominator;
 * null until something is adjudicated (renders as "—").
 */
export function worksheetScore(findings: readonly AuditFinding[]): number | null {
  const scored = findings.filter(
    (finding) =>
      finding.adjudication !== 'pending' &&
      finding.adjudication !== 'na' &&
      finding.status !== 'not_applicable',
  );
  if (scored.length === 0) return null;
  const passes = scored.filter((finding) => finding.status === 'pass').length;
  return passes / scored.length;
}
