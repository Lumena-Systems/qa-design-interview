import type { LivingArrangements } from '@shared/living-arrangements';

import type { AdvanceDirective } from './advance-directive';
import type { Allergy, AllergyCategory } from './allergy';
import type { F2FReviewStatusCode } from './f2f-review-status';
import type { InitialDocumentationStatus } from './initial-documentation-status';
import type { IntakeStatus } from './intake-status';
import type { ReferralNote } from './referral-note';
import type {
  AuthorizationFrequency,
  AuthorizationStatus,
  AuthorizationType,
  AuthorizationUnitType,
  AuthorizationVerificationMethod,
} from '@shared/authorization';
import type { ClaimListPosition } from '@shared/billing';
import type { InterpreterSource } from '@shared/interpreter-source';
import type { MspType } from '@shared/msp-type';
import type { PatientType } from '@shared/patient-type';
import type { PhysicianRole } from '@shared/physician-role';
import type { ReferralStatus } from '@shared/referral-status';
import type { ServiceLine } from '@shared/service-line';

// Patient lifecycle status, patient type, and service line are each the single
// cross-package source of truth in @shared (mirroring their Prisma enums).
export type { PatientType, ReferralStatus, ServiceLine };
export type { IntakeStatus };
export type ReferralSourceType = 'Physician' | 'Facility' | 'Other';

export type EpisodeTiming = '1-Early' | '2-Later' | 'UK-Unknown' | 'NA-NotApplicable';
export type ClaimAddressType = 'Electronic / EDI' | 'Paper Claims' | 'Appeals' | 'Correspondence';

// Medicare Secondary Payer type — the single cross-package source of truth in
// @shared/msp-type (the reason Medicare pays second; carries the UB-04 value code).
export type { MspType };

export interface ClaimAddress {
  id: string;
  addressType: ClaimAddressType;
  payerId?: string;
  attentionTo?: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  isPrimary: boolean;
}

export interface PayorSource {
  id: string;
  payorType: string;
  payorSourceId: string;
  payorSourceName: string;
  listOnClaimAs: ClaimListPosition;
  additionalInfo: 'Primary' | 'Secondary' | 'InformationalOnly';
  supplyBilling: string;
  episodeLengthDays?: number;
  /**
   * When true, this payer processes visits through physician-approved orders
   * rather than requiring prior authorization (e.g. Medicare FFS / PDGM, most
   * Medicaid FFS programs). Defaults to false; auto-derived from `payorType`
   * in the backend when not explicitly set. Medicare Advantage / Part C plans
   * are auth-driven even though they carry "Medicare" in the name — do NOT
   * auto-set them here.
   */
  isOrderDriven?: boolean;
  // NOTE(data-model): payorCode (EDI payer routing ID, e.g. "00710" for Medicare via Availity,
  // "20148" for Humana) is a PAYER-level constant, not a per-patient field. It belongs on the
  // agency's payer master record (to be built), not here. Do not re-add it to PayorSource.
  secondaryIdentification?: string;
  // NOTE(data-model): the following boolean flags were removed from per-patient intake because
  // they are PAYER-MASTER-LEVEL or system-level settings — the same value applies to every
  // patient with a given payer, so they belong on the agency payer library record (to be built),
  // not repeated per patient. When building the payer master, reinstate each one there:
  //
  //   active                    — whether this payer record is billable (payer master: enabled/disabled)
  //   pocRequired               — payer requires a signed CMS-485 Plan of Care (42 CFR §484.60)
  //   assignmentOfBenefits      — patient assigns payment to agency; required for Medicare
  //   holdFromBilling           — suppress claim generation; move to billing module, not intake
  //   generateOasisWorkflow     — payer requires OASIS at SOC (always true for Medicare; state-specific for Medicaid)
  //   generateConcurrentWorkflow — dual-eligibility: generate workflow for both primary + secondary simultaneously
  //   patientInHmo              — HHCAHPS survey flag; derive from payer type (MedicareAdvantage/MCO → true)
  //   dNPWT                     — debridement/non-contact wound treatment modifier required by this payer
  //   cliaFiling                — payer requires CLIA number on lab claims; agency-level certification (42 CFR §493)
  //   additionalPrimary         — HCHB-specific MSP edge case; revisit if needed
  // Medicare-specific (HCHB "Medicare" sub-section)
  // OASIS M0110 — Episode Timing (Early vs. Later PDGM period)
  episodeTiming?: EpisodeTiming;
  // OASIS A0600B — Medicare Beneficiary Identifier; required for PDGM claim submission
  mbi?: string;
  /**
   * Why Medicare pays second, when this source is listed as SECONDARY and is a
   * Medicare payer. Drives the UB-04 value code on the MSP claim. Only meaningful
   * when listOnClaimAs === 'SECONDARY'.
   */
  mspType?: MspType;
  medicareAEffective?: string;
  medicareBEffective?: string;
  // Used for Medicare Advantage / Part C plans and commercial plans
  groupPlanNo?: string;
  groupPlanName?: string;
  policySubscriberId?: string;

  // Medicaid-specific (OASIS A0700)
  medicaidNumber?: string;
  medicaidPending?: boolean;
  notMedicaidRecipient?: boolean;

  // Commercial / managed care — subscriber info when insured ≠ patient
  subscriberName?: string;
  subscriberDob?: string;
  subscriberRelationship?: string;

  // Per-payor claim submission addresses
  claimAddresses?: ClaimAddress[];

  /**
   * Patient cost-share / benefits captured from the most recent 271 eligibility
   * response (or entered manually by the auth team). Persisted as free-text
   * strings — the 271 returns currency strings like "$1,500" and percentages
   * like "20%", and operators occasionally need to capture qualifiers like
   * "after $250 deductible" — coercing to numbers would force lossy formatting
   * decisions client-side. Drives the "Patient cost-share" block on the
   * auth detail page and the patient-responsibility line on claims.
   */
  annualDeductible?: string;
  deductibleMet?: string;
  oopMax?: string;
  oopMet?: string;
  copayPerVisit?: string;
  coinsurancePct?: string;
  /**
   * ISO date the benefits above were last verified — typically stamped by the
   * 271 response. Drives the "Benefits last verified N days ago — re-verify"
   * nudge on surfaces that depend on accurate patient cost-share.
   */
  benefitsAsOf?: string;
  /** Free-text notes the 271 response surfaced (limits, prior-auth caveats, etc.). */
  benefitsNotes?: string;
}

export interface PhysicianEntry {
  id: string;
  physicianId: string;
  physicianName: string;
  npi?: string;
  specialty?: string;
  pecosEnrolled: boolean;
  role: PhysicianRole;
  // Signs the CMS-485 (Locator 27) and is the attending physician for the HH period per
  // 42 CFR §424.22 — CMS treats certifying and attending as the same role. NPI → OASIS M0018
  // and UB-04 FL76 (Attending Provider). Exactly one per period.
  isCertifying: boolean;
  isHospiceMedicalDirector?: boolean;
}

export type OnsetExacerbation = 'Onset' | 'Exacerbation';

// OASIS-E2 §I sequencing: row 0 (the first row) IS the M1021 Primary Diagnosis;
// rows 1..n are M1023 Other Diagnoses. There is no separate `isPrimary` flag —
// primacy is derived from position so the data model cannot represent
// "no primary" or "two primaries". `comorbiditySubgroup` and PDGM clinical
// group are derived from the ICD-10 code via `utils/icd10.ts` and never
// stored — the source of truth is the CMS PDGM grouper, not user input.
export interface DiagnosisEntry {
  id: string;
  icdCode: string;
  description: string;
  onsetExacerbation?: OnsetExacerbation;
  onsetExacDate?: string;
  // Optional at intake (typically captured by the OASIS clinician at SOC).
  // OASIS-E2 §13 prohibits SCR on V/W/X/Y/Z codes; the schema enforces this.
  symptomControlRating?: 0 | 1 | 2 | 3 | 4;
}

export interface PharmacyEntry {
  id: string;
  name: string;
  phone?: string;
  fax?: string;
  isPrimary: boolean;
}

// OASIS-E2 M1100 — Living Arrangements (7 mandated response codes)
// AdvanceDirective is a structured record (Type, Location, Contact, Contents)
// — see `advance-directive.ts`. The legacy `AdvanceDirectiveStatus` 3-state
// enum was inadequate (no DNR flag, no document location, no contact) and was
// also incorrectly cited as "OASIS M1100" — M1100 is Living Arrangements,
// while advance directives are governed by 42 CFR §484.50(c)(7).

// `PriorHomeHealth` ("OASIS M1000") was removed: real M1000 is "Inpatient
// facility discharged from in past 14 days" and is *derived* from
// `inpatientEvents` below. Prior home-health period in a 60-day window is
// captured per-payer via `PayorSource.episodeTiming` (OASIS M0110), not here.

export interface EmergencyContact {
  id: string;
  firstName: string;
  lastName: string;
  relationship: string;
  phone: string;
  alternatePhone?: string;
  livesWithPatient: boolean;
  // Role flags — drive patient rights and OASIS M2102 caregiver workflows
  primaryCaregiver: boolean;
  legalRepresentative: boolean;
  patientSelectedRepresentative: boolean;
  notificationOnly: boolean;
}

export interface AddOnEvaluation {
  id: string;
  date?: string;
  discipline: string;
  // Careficient-style service label auto-mapped from discipline (e.g. "PT - Assessment Visit")
  serviceType?: string;
  schedulingAcuity?: string;
}

export type InitiationVisitStatus = 'Pending' | 'Scheduled' | 'Completed' | 'Missed' | 'Cancelled';

export interface InitiationVisit {
  id: string;
  discipline: string;
  serviceCode?: string;
  visitDate?: string;
  schedulingAcuity?: string;
  visitStatus?: InitiationVisitStatus;
  // Clinician assigned to perform this visit (HCHB "Worker" column)
  worker?: string;
  // Payer authorization number covering this visit
  authorization?: string;
}

export interface SkillEntry {
  id: string;
  skill: string;
  discipline: string;
  active: boolean;
}

export interface QualifierEntry {
  id: string;
  qualifier: string;
  active: boolean;
}

export interface CareTeamMember {
  id: string;
  employeeId: string;
  lastName: string;
  firstName: string;
  jobDescription: string;
  isCaseManager: boolean;
  workerCategory: string;
}

export interface InpatientEvent {
  id: string;
  facility: string;
  admitDate: string;
  dischargeDate?: string;
  surgeryDate?: string;
  inpatientMrNo?: string;
  reasonForAdmission: string;
  observation: boolean;
}

// Authorization value sets are the single cross-package source of truth in
// @shared/authorization (mirrored into the referral extrasJson on both tiers).
export type {
  AuthorizationFrequency,
  AuthorizationStatus,
  AuthorizationType,
  AuthorizationUnitType,
  AuthorizationVerificationMethod,
};

export interface AuthorizationEntry {
  id: string;
  // Links to a PayorSource.id in payorSources[]. Must be a non-Medicare payer —
  // Medicare home health is a FFS benefit and does not require prior authorization.
  payorSourceId: string;
  authNumber: string;
  authType: AuthorizationType;
  startDate: string;
  endDate: string;
  // Disciplines approved by the payer (e.g. "Skilled Nursing", "PT")
  authorizedServices: string[];
  authorizedUnits: number;
  unitType: AuthorizationUnitType;
  frequency?: AuthorizationFrequency;
  status: AuthorizationStatus;
  verificationMethod?: AuthorizationVerificationMethod;
  verifiedBy?: string;
  notes?: string;
}

export interface Referral {
  id: string;
  /** The Patient this referral resolves to (the demographic system of record). */
  patientId?: string;
  status: ReferralStatus;
  intakeStatus?: IntakeStatus;
  notes?: ReferralNote[];
  completionPercent: number;
  patientType: PatientType;
  serviceLine: ServiceLine;
  mrn?: string;
  createdAt: string;
  updatedAt: string;

  // Branch Info tab
  branch?: string;
  team?: string;

  // Referral Source tab — receipt
  referralDate: string;
  referralTakenBy: string;
  referralSourceType?: ReferralSourceType;
  referralType: string;
  // Source entity (which entity referred — physician or facility, not both)
  referringPhysicianId?: string;
  referringPhysicianName?: string;
  agencyId?: string;
  agencyName?: string;
  methodOfDelivery?: string;
  // Referral Contact — the specific person to call at the source (unified)
  referralContactName?: string;
  referralContactRole?: string;
  referralContactPhone?: string;
  referralContactPhone2?: string;
  referralContactEmail?: string;

  // Demographics tab
  livingArrangements?: LivingArrangements;
  emergencyContacts?: EmergencyContact[];
  firstName?: string;
  middleInitial?: string;
  lastName?: string;
  suffix?: string;
  dob?: string;
  gender?: string;
  race?: string;
  ethnicity?: string;
  maritalStatus?: string;
  nickname?: string;
  religion?: string;
  legacyMrNumber?: string;
  phone?: string;
  alternatePhone?: string;
  email?: string;
  // Service location (patient's care address)
  serviceLocationType?: string;
  serviceLocationName?: string;
  serviceLocationPhone?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  county?: string;
  // CMS CBSA wage-index fields — drives Medicare reimbursement geographic adjustment
  cbsaCode?: string;
  cbsaName?: string;
  wageIndex?: number;
  evacuationZone?: string;
  mailingAddressSameAsService?: boolean;
  mailingStreet?: string;
  mailingCity?: string;
  mailingState?: string;
  mailingZip?: string;
  // Primary / physical residence — address of record (eligibility, CBSA wage
  // index), distinct from the service location where care is delivered.
  primaryAddressSameAsService?: boolean;
  primaryStreet?: string;
  primaryCity?: string;
  primaryState?: string;
  primaryZip?: string;
  primaryCounty?: string;
  // Evacuation address — emergency-preparedness relocation (CMS CoP §484.102).
  evacuationAddressSameAsService?: boolean;
  evacuationStreet?: string;
  evacuationCity?: string;
  evacuationState?: string;
  evacuationZip?: string;
  travelDirections?: string;
  serviceLocationNotes?: string;
  language?: string;
  // Language & communication. Additional language has no regulatory mandate;
  // interpreter sources drive OASIS A1110B + the §1557 "offer a qualified
  // interpreter" duty; auxiliary aids back the ADA/§504/§1557 effective-
  // communication obligation.
  additionalLanguage?: string;
  interpreterSources?: InterpreterSource[];
  auxiliaryAids?: string;
  /** SSN is write-only from the client; reads never return the plaintext. */
  ssn?: string;
  /** Masked last four of the SSN held (encrypted) on the linked patient. */
  ssnLast4?: string;
  /** Whether an SSN is on file (for the masked display + reveal affordance). */
  hasSsn?: boolean;
  /** Start-of-care date stamped at admission. */
  socDate?: string;

  // Referral Source tab — intake notes
  additionalInfo?: string;

  // Payor Sources tab
  // UB-04 FL14/FL15 — period-level, same fact for all payers on this referral
  priorityOfAdmission?: string;
  pointOfOrigin?: string;
  payorSources: PayorSource[];

  // Authorizations tab — only applies to Medicaid, Managed Care, Commercial, MA, and other non-Medicare payers
  authorizations: AuthorizationEntry[];

  // Physicians tab
  physicians: PhysicianEntry[];
  // involvePrimaryPhysicianInHospicePOC — retained for Hospice TODO (42 CFR §418.56)
  involvePrimaryPhysicianInHospicePOC?: boolean;

  // Diagnoses tab
  diagnoses: DiagnosisEntry[];
  clinicalComments?: string;
  dmeNeeded?: string[];

  // Pharmacy tab
  pharmacies?: PharmacyEntry[];

  // Scheduling tab
  // Requested SOC date — seeds the scheduling calendar and 5-day OASIS SLA clock
  socRequested?: string;
  disciplines: string[];
  evaluationVisitDate?: string;
  evaluationVisitDiscipline?: string;
  // Careficient-style service label auto-mapped from admitting discipline (e.g. "RN - Assessment Visit")
  evaluationServiceType?: string;
  evaluationSchedulingAcuity?: string;
  performAddOnEvaluation?: boolean;
  addOnEvaluationCount?: number;
  addOnEvaluations?: AddOnEvaluation[];
  allowRapidSubsequentVisit?: boolean;
  initiationVisits?: InitiationVisit[];
  skills?: SkillEntry[];
  qualifiers?: QualifierEntry[];

  // Clinical tab — Patient Information
  evacuationLocation?: string;
  acuityStatus?: string;
  disasterStatus?: string;
  branchContact?: string;
  // Verbal SOC = date the physician verbally ordered start of care. Seeds the
  // 5-day OASIS SLA clock per 42 CFR §484.55(a) and pairs with verbalOrderGivenBy.
  verbalSocDate?: string;
  weightLbs?: string;
  heightIn?: string;
  medicalReleaseCodes?: string;
  pendingReason?: string;
  isPregnant?: boolean;
  enableMedAdminRecord?: boolean;
  supplyDeliveryOnly?: boolean;
  verifyReceiptOfPaperwork?: boolean;
  // Clinical tab — Allergy Profile (Wellsky / Kinnser pattern; drives med-rec)
  allergies?: Allergy[];
  /** Categories the coordinator explicitly recorded "no known allergies" for. */
  nkaCategories?: AllergyCategory[];
  // Clinical tab — Advance Directive (42 CFR §484.50(c)(7) / PSDA, not OASIS)
  advanceDirective?: AdvanceDirective;
  // Clinical tab — Compliance & Consent
  // §484.60(b) governs verbal orders for the plan of care; pair with verbalSocDate.
  verbalOrderGivenBy?: string;
  // §484.50(a)(1)(i) — Patient Rights *packet* sent at intake. The signed
  // acknowledgement is captured by the field clinician at the SOC visit.
  patientRightsNoticeGiven?: boolean;
  patientRightsNoticeDate?: string;
  // 45 CFR §164.520 — HIPAA Notice of Privacy Practices acknowledgement.
  consentObtainedDate?: string;
  // Eligibility verification timestamp; the verification method/result lives
  // on each PayorSource. Surfaced here as a read-only roll-up date.
  eligibilityVerifiedDate?: string;
  // Clinical tab — workflow gate set by Clinical Management after review.
  initialDocumentationStatus?: InitialDocumentationStatus;
  documentationVerifiedBy?: string;
  documentationVerifiedAt?: string;
  careTeam: CareTeamMember[];
  inpatientEvents: InpatientEvent[];
  f2fDate?: string;
  f2fPhysicianId?: string;
  f2fPhysicianName?: string;
  // Credential type of the practitioner who conducted the encounter — required when the
  // F2F was performed by an allowed NPP (42 CFR §424.22(a)(1)(ii)).
  f2fPractitionerType?: 'Physician' | 'NP' | 'PA' | 'CNS';
  f2fDocumentationReceived?: boolean;
  /** HCHB Face-to-Face Collection (HH only). */
  f2fCollection?: 'NotRequired' | 'Required' | 'CompletedOnPaper';
  f2fAgencyTakenDate?: string;
  f2fSendFormToPhysician?: boolean;
  f2fCertifyingPhysicianId?: string;
  f2fCertifyingPhysicianName?: string;
  /** Physician on the signed CMS-485 — may differ from F2F and certifying roles. */
  f2fPocPhysicianId?: string;
  f2fPocPhysicianName?: string;
  f2fReviewStatus?: F2FReviewStatusCode;
  f2fDateSent?: string;
  f2fDateSigned?: string;
  /** Clinical manager sign-off (HCHB Approve F2F Encounter). */
  f2fApprovedAt?: string;
  f2fApprovedBy?: string;

  // Computed / metadata
  nonAdmitReason?: string;
  nonAdmitDetail?: string;
  source?: string;

  // Soft-delete / archive lifecycle
  archived?: boolean;
  archivedAt?: string;
  archivedBy?: string;
  archiveReason?: string;
}
