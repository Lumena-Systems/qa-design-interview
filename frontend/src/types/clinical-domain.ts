/** Domain types for the Clinical Management cockpit. */

import type { AttachmentLinkedEntity, AttachmentType } from '@shared/attachment';
import type { AuditAction, AuditOutcome } from '@shared/audit';
import type { HospiceLevelOfCare } from '@shared/hospice';
import type { FaxStatus, OrderDeliveryChannel, OrderStatus, OrderType } from '@shared/order';
import type { PlanOfCareKind, PlanOfCareStatus } from '@shared/plan-of-care';
import type { VisitStatus } from '@shared/visit';

import type { ClinicalTaskSchedulingPrefill } from './clinical-task-scheduling-prefill';
import type { VisitRecurrenceRule } from './visit-recurrence';
import type { VisitAuthorizationStatus } from './visit-authorization';

// Order type/status/fax/delivery-channel are the single cross-package source of
// truth in @shared/order (mirrors backend/src/types/order.ts).
export type { FaxStatus, OrderDeliveryChannel, OrderStatus, OrderType };

export interface Order {
  id: string;
  referralId: string;
  type: OrderType;
  status: OrderStatus;
  text: string;
  orderingPhysicianId?: string;
  orderingPhysicianName?: string;
  verbalReceivedBy?: string;
  verbalReceivedAt?: string;
  /** True when the receiving clinician's discipline (LVN/LPN/aide) requires an RN to cosign the verbal order before it goes to the MD. */
  requiresRnCosign?: boolean;
  /** RN cosign metadata — internal agency witness, distinct from the physician's signature. */
  rnCosignedAt?: string;
  rnCosignedBy?: string;
  rnCosignerId?: string;
  sentAt?: string;
  /** Stamped only when the physician's actual signature arrives via return-fax / e-sign. */
  signedAt?: string;
  /** "MD Sign Date" — when the physician signed the returned paper. */
  physicianSignedAt?: string;
  /** "Received Date" — when the signed order arrived back at the agency. */
  receivedAt?: string;
  receivedBy?: string;
  returnFaxAttachmentId?: string;
  voidedAt?: string;
  voidReason?: string;
  faxStatus: FaxStatus;
  faxSentAt?: string;
  amendmentHistory?: Array<{ text: string; amendedAt: string; amendedBy: string }>;
  /** How this order was delivered to the physician. */
  howSent?: OrderDeliveryChannel;
  /** Date the physician is expected to return the signed order. */
  dateExpected?: string;
  /** When false, suppresses routing to the physician (e.g. verbal-only order). */
  sendToPhysician: boolean;
  /** Verbal-order confirmation that the order was read back to the issuing physician. */
  orderReadBack?: 'Y' | 'N';
  /** Whether the ABN (Advance Beneficiary Notice) was delivered to the patient. */
  abnDelivered?: 'Y' | 'N' | 'NA';
  /** Secondary physician NPI when the signing MD differs from the ordering MD. */
  secondaryPhysicianId?: string;
  secondaryPhysicianName?: string;
  /** QA Center approval (Clinical Manager / DON) — releases the order to to-be-sent. */
  approvedAt?: string;
  approvedBy?: string;
  /** QA return loop — the most recent return's reason and reviewer. */
  qaReturnReason?: string;
  qaReviewedAt?: string;
  qaReviewedBy?: string;
  /** Reason recorded when the order is returned by the physician citing wrong physician. */
  wrongPhysicianRejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

// The status union, plan-kind union, and the certification state machine are the
// single cross-package source of truth in @shared/plan-of-care (mirrors @shared/order).
export type { PlanOfCareKind, PlanOfCareStatus };

export interface VisitFrequency {
  discipline: string;
  frequencyPerWeek: number;
  durationWeeks: number;
}

export interface PocGoal {
  id: string;
  text: string;
  targetDate?: string;
}

export interface PocMedication {
  id: string;
  name: string;
  dose: string;
  route: string;
  frequency: string;
  newOrChanged: 'N' | 'C' | 'U';
}

export interface PocDiagnosis {
  code: string;
  description: string;
  date?: string;
}

/**
 * Structured CMS-485 locator data — exact mirror of the backend type
 * (backend/src/types/plan-of-care.ts). The numeric prefix matches the locator
 * number on the official Form CMS-485 (C-3) (12-14) verbatim; boxes
 * 18.A/18.B/19/20 store the on-form codes from @shared/cms485.
 */
export interface PocCms485 {
  /** 1. Patient's HI Claim No. — where applicable (Medicare payers). */
  loc1HiClaimNo?: string;
  /** 2. Start Of Care Date. */
  loc2SocDate: string;
  /** 3. Certification Period (From / To). */
  loc3CertPeriodStart: string;
  loc3CertPeriodEnd: string;
  /** 4. Medical Record No. */
  loc4MedicalRecordNo?: string;
  /** 5. Provider No. (CMS-issued). */
  loc5ProviderNo?: string;
  /** 6. Patient's Name and Address. */
  loc6PatientNameAddress: string;
  /** 7. Provider's Name, Address and Telephone Number. */
  loc7ProviderNameAddress: string;
  /** 8. Date of Birth. */
  loc8Dob: string;
  /** 9. Sex. */
  loc9Sex?: 'M' | 'F' | 'X';
  /** 10. Medications: Dose/Frequency/Route — (N)ew (C)hanged markers. */
  loc10Medications: PocMedication[];
  /** 11. ICD Principal Diagnosis + date. */
  loc11PrincipalDiagnosis?: PocDiagnosis;
  /** 12. ICD Surgical Procedure + date — where applicable; blank when none. */
  loc12SurgicalProcedures: PocDiagnosis[];
  /** 13. ICD Other Pertinent Diagnoses + dates. */
  loc13OtherDiagnoses: PocDiagnosis[];
  /** 14. DME and Supplies. */
  loc14DmeAndSupplies: string;
  /** 15. Safety Measures. */
  loc15SafetyMeasures: string;
  /** 16. Nutritional Req. */
  loc16NutritionalRequirements: string;
  /** 17. Allergies. */
  loc17Allergies: string;
  /** 18.A. Functional Limitations — coded checkboxes (@shared/cms485). */
  loc18aFunctionalLimitations: string[];
  /** 18.A. "B Other" specification — required iff code B is checked. */
  loc18aOtherSpecify?: string;
  /** 18.B. Activities Permitted — coded checkboxes (@shared/cms485). */
  loc18bActivitiesPermitted: string[];
  /** 18.B. "D Other" specification — required iff code D is checked. */
  loc18bOtherSpecify?: string;
  /** 19. Mental Status — coded checkboxes (@shared/cms485). */
  loc19MentalStatus: string[];
  /** 19. "8 Other" specification — required iff code 8 is checked. */
  loc19OtherSpecify?: string;
  /** 20. Prognosis — single code (@shared/cms485). */
  loc20Prognosis?: string;
  /** 21. Orders for Discipline and Treatments (Specify Amount/Frequency/Duration). */
  loc21OrdersForDisciplineAndTreatments: string;
  /** 22. Goals / Rehabilitation Potential / Discharge Plans. */
  loc22GoalsAndDischarge: string;
  /**
   * Whether care started on a verbal SOC order — gates box 23, which the form
   * marks "Where Applicable". When true, both box-23 fields are required.
   */
  verbalSocApplies?: boolean;
  /** 23. Nurse's Signature and Date of Verbal SOC Where Applicable. */
  loc23NurseSignature?: string;
  loc23VerbalSocDate?: string;
  /** 24. Physician's Name and Address. */
  loc24PhysicianNameAddress?: string;
  /** 25. Date HHA Received Signed POC. */
  loc25DateHhaReceivedSignedPoc?: string;
  /**
   * 26. Physician certification statement — pre-printed text
   * (@shared/cms485 CMS485_CERTIFICATION_STATEMENT), attested by the box-27
   * signature. Stored as the agency-side acknowledgement that the statement
   * was presented on the form sent for signature.
   */
  loc26CertificationAcknowledged: boolean;
  /** 27. Attending Physician's Signature and Date Signed. */
  loc27AttendingPhysicianSignature?: string;
  loc27DateSignedByPhysician?: string;
  // 28. Penalty statement — pre-printed text (CMS485_PENALTY_STATEMENT);
  // nothing is captured, so it carries no field.
}

/**
 * One problem in the hospice IDG plan — the HCHB Pathway → Problem Statement →
 * Intervention → Goal tree. Removed problems are retained (HCHB "Hide Removed
 * Items") so the IDG history stays auditable.
 */
export interface HospiceIdgProblem {
  id: string;
  /** HCHB-style pathway grouping (e.g. "End Stage Heart Disease"). */
  pathway?: string;
  problemStatement: string;
  interventions: string[];
  goals: string[];
  removed?: boolean;
}

/**
 * Hospice IDG individualized plan of care — mirror of the backend type
 * (backend/src/types/plan-of-care.ts); the hospice counterpart of the CMS-485
 * sub-object.
 */
export interface HospiceIdgPlan {
  /** Hospice level of care (RHC/CHC/GIP/IRC — @shared/hospice). */
  levelOfCare?: HospiceLevelOfCare;
  /** Terminal + related diagnoses (ICD-10), mirroring the Hospice Tools form. */
  terminalDiagnosis?: PocDiagnosis;
  relatedDiagnoses: PocDiagnosis[];
  problems: HospiceIdgProblem[];
  /** Hospice Tools: discipline frequency for the first week of care. */
  firstWeekFrequency?: string;
  /** "Frequency for next 15 days (to be reassessed at next IDG)" — low/high band. */
  next15DayFrequencyLow?: string;
  next15DayFrequencyHigh?: string;
  /** Axxess Comprehensive Plan of Care sections. */
  comprehensive: {
    medications?: string;
    dme?: string;
    diet?: string;
    supplies?: string;
    activities?: string;
    emergencyPreparedness?: string;
    evacuationAddress?: string;
  };
  /** Axxess attestations: "Plan of Care Reviewed with / Updated with …". */
  reviewedWith: { patient: boolean; caregiver: boolean; facilityStaff: boolean };
  updatedWith: { patient: boolean; caregiver: boolean; facilityStaff: boolean };
  /** Axxess: "New/Changed Orders to IDG Plan of Care Required?" */
  newOrdersRequired?: boolean;
  /** IDG review cycle (≤ HOSPICE_IDG_REVIEW_MAX_DAYS apart). */
  lastIdgReviewAt?: string;
  nextIdgReviewDue?: string;
}

export interface PlanOfCare {
  id: string;
  referralId: string;
  /**
   * Which document this plan is: the home-health CMS-485 (default) or the
   * hospice IDG individualized plan. Selects the status graph, the editor,
   * and which sub-object (`cms485` / `hospicePlan`) carries the content.
   */
  planKind: PlanOfCareKind;
  certPeriodStart: string;
  certPeriodEnd: string;
  disciplines: string[];
  visitFrequencies: VisitFrequency[];
  goals: PocGoal[];
  status: PlanOfCareStatus;
  signingPhysicianId?: string;
  signingPhysicianName?: string;
  signedAt?: string;
  /**
   * Date the agency received the physician-signed 485 (CMS-485 locator 22).
   * Gates the claim — a plan cannot reach `signed` without it.
   */
  signedReceivedDate?: string;
  /** When the agency sent the 485 to the physician for signature. */
  sentToPhysicianAt?: string;
  sourceOasisId?: string;
  /**
   * The Order(485/recert) that carries this plan's certification signature. Set
   * when the plan is sent to the physician; cleared on amendment.
   */
  certifyingOrderId?: string;
  /**
   * Derived, always present on an API response: whether the episode claim may be
   * released — signed with the signed copy on file. The backend computes it for
   * every plan in rowToDto, so it is a required part of the read contract.
   */
  claimReleaseReady: boolean;
  /** Derived: why the claim is held — present only when not ready. */
  claimReleaseBlockReason?: string;
  version: number;
  /**
   * Prior version this row amends. Null for an original plan; set on every
   * amendment so the version chain is recoverable.
   */
  parentPlanOfCareId?: string;
  /** Why this amendment was made. */
  amendmentReason?: string;
  /**
   * Snapshot list of prior versions — populated as the POC advances through
   * status transitions (coding-review, physician signing, amendments).
   */
  versionHistory?: Array<{ version: number; savedAt: string; savedBy: string; status: PlanOfCareStatus }>;
  cms485?: PocCms485;
  /** Hospice IDG plan structure (planKind 'hospice-idg'). */
  hospicePlan?: HospiceIdgPlan;
  /**
   * Set by a Clinical Manager after clearing the physician signature so that
   * Medical Records may change the ordering physician on an already-signed 485.
   */
  pocSignatureCleared?: boolean;
  createdAt: string;
  updatedAt: string;
}

// Visit status is the single cross-package source of truth in @shared/visit.
export type { VisitStatus };

export interface Visit {
  id: string;
  referralId?: string;
  scheduledAt: string;
  endAt?: string;
  completedAt?: string;
  clinicianId?: string;
  clinicianName?: string;
  discipline?: string;
  visitType?: string;
  branch?: string;
  episodeId?: string;
  status: VisitStatus;
  /** Google Calendar–style recurrence when status is `recurring`. */
  recurrence?: VisitRecurrenceRule;
  authorizationId?: string;
  authorizationNumber?: string;
  authorizationStatus?: VisitAuthorizationStatus;
  /** Compact payer auth label for calendar chips (HCHB Authorization column). */
  authorizationChipLabel?: string;
  authMissing?: boolean;
  missedReason?: string;
  missedNote?: string;
  narrative?: string;
  coordinationNote?: string;
  visitNote?: string;
  durationMinutes?: number;
  oasisAssessmentId?: string;
  planOfCareId?: string;
  createdAt: string;
  updatedAt: string;
}

export type AttachmentSource = 'fax' | 'upload';
export type AttachmentStatus = 'unrouted' | 'routed' | 'archived';
export type AttachmentCategory =
  | 'referral-packet'
  | 'f2f-encounter'
  | 'physician-order'
  | 'insurance-card'
  | 'consent'
  | 'signature-form'
  | 'advance-directive'
  | 'lab-result'
  | 'other';

export type AttachmentScope = 'patient' | 'episode';

// Attachment type / linked-entity are the single cross-package source of truth
// in @shared/attachment (mirrors the Prisma AttachmentType / AttachmentLinkedEntity
// enums); consumers import them from there directly. Used below for the
// chart-document fields (LUM-330).

export interface Attachment {
  id: string;
  referralId?: string;
  episodeId?: string;
  scope?: AttachmentScope;
  source: AttachmentSource;
  mime: string;
  sha256: string;
  originalName: string;
  demoFile?: string;
  sizeBytes: number;
  category?: AttachmentCategory;
  signatureFormId?: string;
  status: AttachmentStatus;
  includedInMedicalRecord?: boolean;
  viewableInLumenaHealthMobile?: boolean;
  comments?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  routedAt?: string;
  routedBy?: string;
  routingNote?: string;
  archivedAt?: string;
  archivedBy?: string;

  // ── Patient-chart document model (LUM-330) ──────────────────────────────────
  /** Patient whose chart this document is filed on. */
  patientId?: string;
  /** Document type. */
  type?: AttachmentType;
  /** The record the document is filed against; Client = patient-level. */
  linkedEntity?: AttachmentLinkedEntity;
  /** Id of the linked Episode / Order / Visit when not Client-level. */
  linkedEntityId?: string;
  /** Employee ids notified for renewal reminders (LUM-346). Always present (defaults to []). */
  recipients: string[];
  /** Days before effectiveTo to raise a renewal reminder. */
  renewalReminderDays?: number;
  /** Soft-delete flag. false = logically deleted (never hard-deleted). Always present. */
  active: boolean;
  deletedAt?: string;
  deletedBy?: string;
  deleteReason?: string;

  createdAt: string;
  updatedAt: string;
}

// Audit action/outcome are the single cross-package source of truth in
// @shared/audit (mirror the Prisma AuditAction / AuditOutcome enums).
export type { AuditAction, AuditOutcome };

export interface AuditEvent {
  id: string;
  actorUserId: string;
  actorRole: string;
  occurredAt: string;
  action: AuditAction;
  resourceType: string;
  resourceId: string;
  beforeJson?: string;
  afterJson?: string;
  requestId?: string;
  ip?: string;
  userAgent?: string;
  outcome: AuditOutcome;
}

export type ClinicalTaskType =
  | 'f2f-pending'
  | 'docs-pending'
  | 'allergy-reconcile'
  | 'advance-directive'
  | 'poc-pending'
  | 'poc-coding-review'
  | 'oasis-qa'
  | 'oasis-qa-edits'
  | 'oasis-lock'
  | 'oasis-export'
  | 'order-pending'
  | 'order-rn-cosign'
  | 'recert-due'
  | 'visit-unassigned'
  | 'visits-behind-plan'
  | 'visit-note-cosign'
  | 'attachment-unrouted'
  | 'verify-signed-docs-med-release'
  | 'process-order-to-physician'
  | 'process-485-to-physician'
  | 'process-f2f-to-physician'
  | 'resubmit-fax'
  | 'notify-physician'
  | 'fax-period-summary-hospital'
  | 'review-print-signature-forms';

export type ClinicalTaskSeverity = 'high' | 'medium' | 'low';

export type ClinicalTaskResponsiblePosition =
  | 'Clinical Management'
  | 'Medical Records'
  | 'Coding Specialist'
  | 'Intake Coordinator'
  | 'Scheduler';

export interface ClinicalTask {
  id: string;
  referralId: string;
  patientName: string;
  mrn?: string;
  type: ClinicalTaskType;
  typeLabel: string;
  description: string;
  severity: ClinicalTaskSeverity;
  ageDays: number;
  resourceId?: string;
  /** Deep-link path (relative to /app/) the row click navigates to. */
  actionPath: string;
  schedulingPrefill?: ClinicalTaskSchedulingPrefill;
  /** Demo: all roles visible; production worklists scope to the signed-in user's position. */
  responsiblePosition: ClinicalTaskResponsiblePosition;
  /**
   * Person-level assignment. Optional because the backend does not yet emit
   * these — the frontend stubs them via {@link enrichTaskWithAssignee} so
   * "My queue" filtering and the Task Queue "Assigned to" column have
   * something to bind against. Once the API adds the field, drop the stub.
   */
  assigneeUserId?: string;
  assigneeName?: string;
  assigneeFirstName?: string;
  assigneeLastName?: string;
}
