/**
 * Physician order value sets — the single cross-package definition shared by the
 * backend and the frontend (the frontend imports them as `@shared/order`; see
 * the `shared-constants` rule).
 *
 * These are app-layer unions (not Prisma native enums — order type/status carry
 * hyphens and `485`, so the columns are String-typed and the app enforces the
 * set). They mirror `backend/src/types/order.ts`. Keep this module browser-safe
 * (literals + pure constants only, no Node or Prisma imports) so the frontend
 * can bundle it; derive every Zod enum and option list from these arrays.
 */

/**
 * Order document types. "Verbal" is deliberately *not* a type: in the vendor
 * systems this app mirrors (HCHB PointCare, Axxess), verbal capture is a
 * checkbox attribute on any order type — an order is verbal iff
 * `verbalReceivedAt` is recorded. See `isVerbalOrder`.
 */
export const ORDER_TYPE_VALUES = [
  'interim',
  'supplemental',
  '485',
  'recert',
  'cert-period-adjustment',
] as const;

export type OrderType = (typeof ORDER_TYPE_VALUES)[number];

/**
 * Order lifecycle buckets, mirroring the Axxess Orders Management pipeline
 * (Pending Co-Signature → QA Center → To Be Sent → Pending MD Signature →
 * Completed) and the HCHB Order Console processing flow:
 *
 *   pending-cosign — taken by an LVN/LPN/aide; awaiting the RN witness cosign.
 *   pending-qa     — awaiting QA Center approval (Clinical Manager / DON).
 *   returned       — QA returned it to the clinician with a reason; resubmit
 *                    re-enters pending-qa.
 *   to-be-sent     — QA-approved and ready to send for physician signature.
 *   sent           — out with the physician, awaiting the signed return.
 *   signed         — the physician's authenticated signature is on file.
 *   voided         — closed without a signature (reason required).
 */
export const ORDER_STATUS_VALUES = [
  'pending-cosign',
  'pending-qa',
  'returned',
  'to-be-sent',
  'sent',
  'signed',
  'voided',
] as const;

export type OrderStatus = (typeof ORDER_STATUS_VALUES)[number];

/**
 * The internal-review leg of the lifecycle — statuses where the order has not
 * yet cleared QA and so must not be sent to the physician. The Order Console
 * shows these read-only ("In QA"); they are actionable only from the QA Center.
 */
export const ORDER_QA_PIPELINE_STATUSES = [
  'pending-cosign',
  'pending-qa',
  'returned',
] as const satisfies readonly OrderStatus[];

export function isOrderInQaPipeline(status: OrderStatus): boolean {
  return (ORDER_QA_PIPELINE_STATUSES as readonly OrderStatus[]).includes(status);
}

export const FAX_STATUS_VALUES = ['not-sent', 'pending', 'sent', 'failed'] as const;

export type FaxStatus = (typeof FAX_STATUS_VALUES)[number];

/** Verbal-order read-back confirmation flag — `Y` once the receiving clinician confirms the read-back. */
export const ORDER_READ_BACK_VALUES = ['Y', 'N'] as const;

export type OrderReadBack = (typeof ORDER_READ_BACK_VALUES)[number];

/**
 * How an order was transmitted to the physician (the order `howSent` field).
 * `portal` is the agency's physician portal (e.g. axxessmd.com, where the
 * physician reviews and signs outstanding orders) — a first-class delivery
 * channel in the training corpus, distinct from third-party `electronic`
 * e-delivery; `pickup` is in-person collection. Related to but distinct from
 * the physician's *default* routing channel (`@shared/order-delivery`, the
 * Prisma `OrderDelivery` enum), which has no `pickup`.
 */
export const ORDER_DELIVERY_CHANNEL_VALUES = [
  'portal',
  'fax',
  'mail',
  'courier',
  'electronic',
  'pickup',
] as const;

export type OrderDeliveryChannel = (typeof ORDER_DELIVERY_CHANNEL_VALUES)[number];

/** Default number of calendar days to add for the expected physician return date. */
export const DEFAULT_EXPECTED_RETURN_DAYS = 7;

/**
 * Order status state machine — the single cross-package definition of which
 * status moves are legal, mirroring `@shared/referral-status` for the patient
 * lifecycle and `@shared/plan-of-care` for the certification pipeline.
 *
 * An order is created into the QA leg (`pending-cosign` when the receiving
 * clinician requires an RN witness, otherwise `pending-qa`; a creator with the
 * bypass-QA permission lands directly at `to-be-sent`). QA approval releases it
 * to `to-be-sent`; QA can instead return it to the clinician with a reason, and
 * a resubmit re-enters `pending-qa`. The cosign → `to-be-sent` shortcut exists
 * for cosigners holding the cosign-and-approve permission (route-enforced).
 *
 * On the signature leg, `signed` is reachable from `to-be-sent` as well as
 * `sent` — the match-return-fax step closes the loop whether or not a separate
 * send was recorded. `signed` and `voided` are terminal: a signed order is
 * read-only and any correction is a new order, and a voided order is closed.
 * Routing every status change through this graph enforces the QA gate ("a QA
 * pending order is unable to be sent out for signature") at the API, not just
 * in the UI.
 *
 * The physician-decline state and its transition belong to the send/signature
 * workflow (LUM-336) and are added there.
 *
 * Keep this module browser-safe so the frontend can derive its guards from the
 * same graph — never re-list the values.
 */
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  'pending-cosign': ['pending-qa', 'to-be-sent', 'voided'],
  'pending-qa': ['to-be-sent', 'returned', 'voided'],
  returned: ['pending-qa', 'voided'],
  'to-be-sent': ['sent', 'signed', 'voided'],
  sent: ['signed', 'voided'],
  signed: [],
  voided: [],
};

/**
 * Status changes that must carry a reason. Voiding an order is the clinically
 * significant exit where the audit trail needs to record *why*; a QA return
 * must tell the clinician what to fix ("the QA nurse should provide
 * clarification as to why the document is being returned").
 */
export const ORDER_STATUS_CHANGE_REQUIRES_REASON: ReadonlySet<OrderStatus> = new Set<OrderStatus>([
  'voided',
  'returned',
]);

export function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    typeof value === 'string' && Object.prototype.hasOwnProperty.call(ORDER_STATUS_TRANSITIONS, value)
  );
}

/** Whether `from → to` is a permitted status transition. A no-op is not. */
export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_STATUS_TRANSITIONS[from].includes(to);
}

/**
 * Where a newly created order enters the lifecycle:
 * cosign requirement wins (the RN witness must come before QA review), then the
 * creator's bypass-QA permission, then the default QA queue.
 */
export function initialOrderStatus(opts: {
  requiresRnCosign?: boolean;
  bypassQa?: boolean;
}): OrderStatus {
  if (opts.requiresRnCosign) return 'pending-cosign';
  if (opts.bypassQa) return 'to-be-sent';
  return 'pending-qa';
}

/** An order is verbal iff verbal receipt was recorded — verbal is an attribute, not a type. */
export function isVerbalOrder(order: { verbalReceivedAt?: string | null }): boolean {
  return Boolean(order.verbalReceivedAt);
}

/**
 * Verbal-order metadata that must be captured as a group. A verbal order is a
 * physician's spoken instruction transcribed by the receiving clinician, so the
 * record must name who received it, when, and that they read it back to the
 * prescriber (CMS CoP §484.60; state nurse practice acts). The receiving
 * clinician must be licensed to take the order — that role filtering is enforced
 * by the verbal-order workflow (LUM-340); here we require the group to be
 * present and the read-back to be explicitly confirmed.
 */
export interface VerbalOrderGroupInput {
  /** True when the order was taken verbally (any order type can be verbal). */
  isVerbal?: boolean;
  verbalReceivedBy?: string;
  verbalReceivedAt?: string;
  /** 'Y' once the receiving clinician confirms they read the order back. */
  orderReadBack?: OrderReadBack;
}

export function validateVerbalOrderGroup(input: VerbalOrderGroupInput): string | null {
  if (!input.isVerbal) return null;
  if (!input.verbalReceivedBy?.trim()) {
    return 'A verbal order must record the clinician who received it';
  }
  if (!input.verbalReceivedAt?.trim()) {
    return 'A verbal order must record the date and time it was received';
  }
  if (input.orderReadBack !== 'Y') {
    return 'A verbal order requires read-back confirmation';
  }
  return null;
}

/**
 * A wound-care order authorises treatment for a specific wound, so it must name
 * the wound it covers. The caller separately verifies that the referenced wound
 * belongs to the same patient as the order.
 */
export interface WoundCareOrderInput {
  woundCareOrder?: boolean;
  woundId?: string;
}

export function validateWoundCareOrder(input: WoundCareOrderInput): string | null {
  if (input.woundCareOrder !== true) return null;
  if (!input.woundId?.trim()) {
    return 'A wound-care order must reference the wound it covers';
  }
  return null;
}
