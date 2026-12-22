/**
 * QA Center value sets — the single cross-package definition shared by the
 * backend and the frontend (imported as `@shared/qa-center`; see the
 * `shared-constants` rule). Keep this module browser-safe (literals only).
 *
 * The QA Center is the cross-document review queue (Axxess QA Center model):
 * clinical notes, OASIS and HOPE assessments, Plans of Care, and physician
 * orders all pass through it for Clinical Manager / DON approval before they
 * can move on (orders to the physician, OASIS/HOPE to lock/export, notes to
 * the legal record).
 */

export const QA_DOCUMENT_TYPE_VALUES = [
  'order',
  'visit-note',
  'oasis',
  'hope',
  'plan-of-care',
  'chart-audit',
] as const;

export type QaDocumentType = (typeof QA_DOCUMENT_TYPE_VALUES)[number];

export const QA_DOCUMENT_TYPE_LABEL: Record<QaDocumentType, string> = {
  order: 'Order',
  'visit-note': 'Visit Note',
  oasis: 'OASIS',
  hope: 'HOPE',
  'plan-of-care': 'Plan of Care',
  'chart-audit': 'Chart Audit',
};

/**
 * Where a document sits in the QA loop:
 *   pending  — awaiting reviewer action
 *   resubmitted — clinician revised the document and it is ready for another review
 *   approved — reviewer approved; document has moved to its next lifecycle leg
 *   returned — sent back to the clinician with a reason; resubmit re-enters QA
 */
export const QA_TASK_STATUS_VALUES = ['pending', 'resubmitted', 'approved', 'returned'] as const;

export type QaTaskStatus = (typeof QA_TASK_STATUS_VALUES)[number];

/** Default QA Center view window — pending tasks from the last 7 days (Axxess default). */
export const QA_CENTER_DEFAULT_WINDOW_DAYS = 7;
