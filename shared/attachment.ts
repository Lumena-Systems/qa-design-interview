/**
 * Patient-chart document value sets — the single cross-package definition shared
 * by the backend and the frontend (the frontend imports them as
 * `@shared/attachment`; see the `shared-constants` rule).
 *
 * These mirror the Prisma `AttachmentType` and `AttachmentLinkedEntity` native
 * enums (backend/data-model/schema/_enums.prisma), which are the system source
 * of truth — the chart-document create path validates against the Prisma enums.
 * This module exists so the browser can render the type / linked-record option
 * lists without importing generated Prisma. Keep it browser-safe (literals only,
 * no Node or Prisma imports). Any value added to the Prisma enum must be added
 * here too.
 */

export const ATTACHMENT_TYPE_VALUES = [
  'FaceSheet',
  'ContinuityOfCare',
  'Consent',
  'Authorization',
  'ExplanationOfBenefits',
  'SignedOrder',
  'Contract',
  'PlanOfCare485',
  'AdvanceDirective',
  'InsuranceCard',
  'PhysicianOrder',
  'FaceToFace',
  'LabResult',
  'ReferralPacket',
  'Other',
] as const;

export type AttachmentType = (typeof ATTACHMENT_TYPE_VALUES)[number];

export const ATTACHMENT_LINKED_ENTITY_VALUES = ['Client', 'Episode', 'Order', 'Visit'] as const;

export type AttachmentLinkedEntity = (typeof ATTACHMENT_LINKED_ENTITY_VALUES)[number];
