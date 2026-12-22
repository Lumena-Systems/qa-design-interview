/**
 * QA Center task — one row in the cross-document review queue. Mirrors
 * `backend/src/types/qa-center.ts`; the value sets come from the shared
 * module so both packages agree on the unions.
 */

import type { QaDocumentType, QaTaskStatus } from '@shared/qa-center';

export type { QaDocumentType, QaTaskStatus };

export interface QaChangeRequestDraft {
  id: string;
  findingId?: string;
  message: string;
}

export interface QaCorrectionRequest {
  returnedAt: string;
  responseDueAt: string;
  sentBy: string;
  sentTo: string;
  messages: string[];
  summary?: string;
}

export interface QaCenterTask {
  /** Stable synthetic id, e.g. `qa-order-<orderId>`. */
  id: string;
  documentType: QaDocumentType;
  /** Human label for the row, e.g. "Order — interim (verbal)", "Visit Note — RN". */
  taskLabel: string;
  resourceId: string;
  referralId: string;
  patientName: string;
  mrn?: string;
  clinicianName?: string;
  /** When the document entered its current QA state (ISO). */
  eventDate: string;
  status: QaTaskStatus;
  /** Staff.id of the reviewer this task is routed to. */
  assignedTo?: string;
  returnReason?: string;
  correctionRequest?: QaCorrectionRequest;
  draftChangeRequests?: QaChangeRequestDraft[];
  previousReview?: { request: string; response: string; returnedAt: string };
  resolvedFindingIds?: string[];
  ageDays: number;
  reviewDueAt?: string;
  reviewTarget?: string;
  branchName?: string;
  serviceLine?: 'Home health' | 'Hospice';
  careTeam?: string;
  /** Frontend route to open the document (relative to /app/). */
  actionPath: string;
}
