/**
 * Plan of Care value sets and certification state machine — the single
 * cross-package definition shared by the backend and the frontend (the frontend
 * imports it as `@shared/plan-of-care`; see the `shared-constants` rule).
 *
 * The status set is an app-layer union (not a Prisma native enum — the values
 * carry hyphens, so the column is String-typed and the app enforces the set),
 * mirroring `@shared/order`. Keep this module browser-safe — literals, type
 * declarations, and pure helpers only (no Node / Prisma / pg imports) — so the
 * frontend can bundle it and derive its Zod enums, guards, and the claim-release
 * banner from the same source.
 */

export const PLAN_OF_CARE_STATUS_VALUES = [
  // The certification workflow, in order. Mapped from the LUM-315 names:
  // Generated → ClinicianReview → QAApproval → SentToPhysician → Signed.
  'draft',
  'awaiting-clinician-review',
  'awaiting-coding-review',
  'pending-physician',
  'signed',
  // Hospice terminal state: the IDG approved the plan. Hospice plans never
  // reach `signed` — there is no physician signature ON the plan (the CTI
  // carries it) — and CMS-485 plans never reach `active`.
  'active',
  'returned-to-clinician',
] as const;

export type PlanOfCareStatus = (typeof PLAN_OF_CARE_STATUS_VALUES)[number];

/**
 * Plan kinds (the corpus split): the Medicare home-health CMS-485, and the
 * hospice IDG individualized plan of care (problem/intervention/goal tree,
 * reassessed at each IDG meeting). One PlanOfCare record, two document shapes.
 */
export const PLAN_OF_CARE_KIND_VALUES = ['cms485', 'hospice-idg'] as const;

export type PlanOfCareKind = (typeof PLAN_OF_CARE_KIND_VALUES)[number];

/**
 * Hospice CoP cadence: the IDG must review/update the plan of care at
 * intervals of no more than 15 days (§418.56(d)) — the Hospice Tools initial
 * POC literally captures "frequency for next 15 days (to be reassessed at
 * next IDG)".
 */
export const HOSPICE_IDG_REVIEW_MAX_DAYS = 15;

/**
 * Plan-of-care certification state machine — the single cross-package definition
 * of which status moves are legal, mirroring `@shared/order` for physician
 * orders. A plan is generated at `draft`, walks the review pipeline one explicit
 * step at a time (clinician review → coding/QA approval → out to the physician),
 * and is certified when the physician signs. There is no auto-advance: every
 * forward move is a deliberate action, and nothing advances past
 * `pending-physician` on its own. Any reviewer can bounce the plan back to the
 * clinician, from which it re-enters the pipeline.
 *
 * `signed` is terminal: a certified plan is read-only and any change is an
 * amendment that spawns a new version (`parentPlanOfCareId`). Critically,
 * `signed` is reachable here only from `pending-physician`, but the generic
 * transition path must NOT perform that move — it runs solely through the sign
 * endpoint, which enforces the certifying-eligibility, principal-diagnosis, and
 * signed-received-date gates. Routing every other status change through this
 * graph enforces the order at the API, not just in the UI.
 */
export const PLAN_OF_CARE_STATUS_TRANSITIONS: Record<PlanOfCareStatus, readonly PlanOfCareStatus[]> =
  {
    draft: ['awaiting-clinician-review'],
    'awaiting-clinician-review': ['awaiting-coding-review', 'returned-to-clinician'],
    'awaiting-coding-review': ['pending-physician', 'returned-to-clinician'],
    'pending-physician': ['signed', 'returned-to-clinician'],
    'returned-to-clinician': ['draft', 'awaiting-clinician-review'],
    signed: [],
    active: [],
  };

/**
 * Hospice IDG plan lifecycle — shorter pipeline than the 485: the clinical
 * review IS the IDG review, and approval activates the plan. There is no
 * coding review and no physician-signature leg (the CTI order carries the
 * physician's signature for hospice). `active` is terminal: per the HCHB
 * guard — "if an order is needed to change the plan of care, please add a
 * new order" — changes to an active plan are amendments that spawn a new
 * version, paired with an interim order for IDT review.
 */
export const HOSPICE_PLAN_OF_CARE_STATUS_TRANSITIONS: Record<
  PlanOfCareStatus,
  readonly PlanOfCareStatus[]
> = {
  draft: ['awaiting-clinician-review'],
  'awaiting-clinician-review': ['active', 'returned-to-clinician'],
  'awaiting-coding-review': [],
  'pending-physician': [],
  'returned-to-clinician': ['draft', 'awaiting-clinician-review'],
  signed: [],
  active: [],
};

/** The transition graph for a plan, selected by its kind. */
export function planOfCareTransitionsFor(
  kind: PlanOfCareKind,
): Record<PlanOfCareStatus, readonly PlanOfCareStatus[]> {
  return kind === 'hospice-idg'
    ? HOSPICE_PLAN_OF_CARE_STATUS_TRANSITIONS
    : PLAN_OF_CARE_STATUS_TRANSITIONS;
}

/**
 * The signed state is reached only through the dedicated sign endpoint. The
 * generic transition path refuses it so the sign-time gates can never be skipped
 * by a plain status change.
 */
export const PLAN_OF_CARE_SIGN_ONLY_STATUS: PlanOfCareStatus = 'signed';

/**
 * Status changes that must carry a reason. Bouncing a plan back to the clinician
 * is the clinically significant move where the audit trail needs to record *why*
 * the reviewer rejected it — the same shape as voiding an order.
 */
export const PLAN_OF_CARE_STATUS_CHANGE_REQUIRES_REASON: ReadonlySet<PlanOfCareStatus> =
  new Set<PlanOfCareStatus>(['returned-to-clinician']);

export function isPlanOfCareStatus(value: unknown): value is PlanOfCareStatus {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(PLAN_OF_CARE_STATUS_TRANSITIONS, value)
  );
}

/** Whether `from → to` is a permitted status transition for the plan kind. A no-op is not. */
export function canTransitionPlanOfCare(
  from: PlanOfCareStatus,
  to: PlanOfCareStatus,
  kind: PlanOfCareKind = 'cms485',
): boolean {
  return planOfCareTransitionsFor(kind)[from].includes(to);
}

/**
 * Whether the episode claim may be released against this plan of care. The
 * Medicare home-health final claim cannot go out until the physician-signed 485
 * is back on file (CMS-485 locator 22), so the claim consumes this readiness
 * rather than reading the raw status — the gate lives with the plan, not the
 * claim. Ready means the plan is `signed` AND the agency has recorded the date it
 * received the signed copy; the sign endpoint enforces both, so a signed plan is
 * normally ready, and the `signedReceivedDate` check fails closed for any legacy
 * row that reached `signed` without one.
 */
export interface PlanOfCareClaimReadiness {
  ready: boolean;
  /** Why the claim is held — present only when not ready. */
  reason?: string;
}

export function planOfCareClaimReadiness(poc: {
  status: PlanOfCareStatus;
  signedReceivedDate?: string;
}): PlanOfCareClaimReadiness {
  if (poc.status !== 'signed') {
    return {
      ready: false,
      reason: 'The plan of care must be physician-signed before the episode claim can be released.',
    };
  }
  if (!poc.signedReceivedDate) {
    return {
      ready: false,
      reason: 'The signed plan of care is not yet recorded as received on file.',
    };
  }
  return { ready: true };
}
