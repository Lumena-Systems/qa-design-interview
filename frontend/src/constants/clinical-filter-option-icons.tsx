import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Archive,
  Ban,
  Briefcase,
  Building2,
  Calendar,
  CalendarPlus,
  CalendarRange,
  CheckCircle2,
  CircleDot,
  CircleOff,
  ClipboardCheck,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileEdit,
  FilePlus,
  FileText,
  FileX,
  FlaskConical,
  HandHeart,
  Heart,
  Home,
  Inbox,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  PenLine,
  Phone,
  Plus,
  Printer,
  RefreshCcw,
  Route,
  Send,
  Shield,
  Stethoscope,
  Tag,
  Undo2,
  Upload,
  UserCheck,
  UserPlus,
  UserRound,
  XCircle,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { createElement } from 'react';

import type { AttachmentType } from '@shared/attachment';

import type { ClinicalTaskCategory } from '@/constants/clinical-hotbox';
import type { ClinicalTaskAgeBucket } from '@/constants/clinical-hotbox-filter-options';
import type { OasisPhase } from '@/constants/oasis';
import { SERVICE_LINE_DISPLAY } from '@/constants/service-line-display';
import type {
  AttachmentCategory,
  AttachmentScope,
  AttachmentSource,
  AuditAction,
  ClinicalTaskResponsiblePosition,
  ClinicalTaskType,
  FaxStatus,
  F2fConsoleSeverityFilter,
  HopeSfvStatus,
  HopeTimepoint,
  OasisAssessmentStatus,
  OasisAssessmentType,
  OrderStatus,
  OrderType,
  PeriodStatus,
  PlanOfCareStatus,
  ServiceLine,
  TherapyReassessmentStatus,
} from '@/types';

const ICON_CLASS = 'size-3.5';

/** Lucide icon as a filter checkbox row icon (matches worklist row icon size). */
export function filterOptionIcon(Icon: LucideIcon): ReactNode {
  return createElement(Icon, { className: ICON_CLASS });
}

export const clinicalTaskTypeFilterIcon: Record<ClinicalTaskType, ReactNode> = {
  'f2f-pending': filterOptionIcon(Stethoscope),
  'docs-pending': filterOptionIcon(Inbox),
  'allergy-reconcile': filterOptionIcon(AlertCircle),
  'advance-directive': filterOptionIcon(FileText),
  'poc-pending': filterOptionIcon(ClipboardList),
  'poc-coding-review': filterOptionIcon(ClipboardCheck),
  'oasis-qa': filterOptionIcon(ClipboardCheck),
  'oasis-qa-edits': filterOptionIcon(ClipboardCheck),
  'oasis-lock': filterOptionIcon(Lock),
  'oasis-export': filterOptionIcon(Send),
  'order-pending': filterOptionIcon(PenLine),
  'order-rn-cosign': filterOptionIcon(UserCheck),
  'recert-due': filterOptionIcon(RefreshCcw),
  'visit-unassigned': filterOptionIcon(UserCheck),
  'visits-behind-plan': filterOptionIcon(CalendarRange),
  'visit-note-cosign': filterOptionIcon(ClipboardList),
  'attachment-unrouted': filterOptionIcon(Inbox),
  // Medical Records task types
  'verify-signed-docs-med-release': filterOptionIcon(FileText),
  'process-order-to-physician': filterOptionIcon(Send),
  'process-485-to-physician': filterOptionIcon(Send),
  'process-f2f-to-physician': filterOptionIcon(Send),
  'resubmit-fax': filterOptionIcon(RefreshCcw),
  'notify-physician': filterOptionIcon(Phone),
  'fax-period-summary-hospital': filterOptionIcon(Send),
  'review-print-signature-forms': filterOptionIcon(ClipboardList),
};

export const oasisStatusFilterIcon: Record<OasisAssessmentStatus, ReactNode> = {
  // Pre-lock authoring + QA pipeline.
  draft: filterOptionIcon(FileEdit),
  'in-progress': filterOptionIcon(FileEdit),
  submitted: filterOptionIcon(Send),
  'in-qa': filterOptionIcon(ClipboardCheck),
  'qa-approved': filterOptionIcon(CheckCircle2),
  'qa-edits-pending': filterOptionIcon(PenLine),
  'qa-edits-declined': filterOptionIcon(XCircle),
  // HCHB CMS-side state machine.
  locked: filterOptionIcon(Lock),
  sent: filterOptionIcon(Send),
  accepted: filterOptionIcon(CheckCircle2),
  rejected: filterOptionIcon(XCircle),
  'do-not-send': filterOptionIcon(FileX),
  'key-field-correction': filterOptionIcon(PenLine),
  'non-key-field-correction': filterOptionIcon(PenLine),
  inactivated: filterOptionIcon(Archive),
};

export const oasisTypeFilterIcon: Record<OasisAssessmentType, ReactNode> = {
  SOC: filterOptionIcon(Home),
  ROC: filterOptionIcon(RefreshCcw),
  Recert: filterOptionIcon(RefreshCcw),
  Transfer: filterOptionIcon(Building2),
  Discharge: filterOptionIcon(LogOut),
};

export const hopeTimepointFilterIcon: Record<HopeTimepoint, ReactNode> = {
  admission: filterOptionIcon(Home),
  huv1: filterOptionIcon(RefreshCcw),
  huv2: filterOptionIcon(RefreshCcw),
  discharge: filterOptionIcon(LogOut),
};

export const hopeSfvFilterIcon: Record<HopeSfvStatus, ReactNode> = {
  'not-required': filterOptionIcon(CircleOff),
  pending: filterOptionIcon(Clock),
  'completed-on-time': filterOptionIcon(CheckCircle2),
  'completed-late': filterOptionIcon(AlertTriangle),
  overdue: filterOptionIcon(AlertCircle),
};

export const orderStatusFilterIcon: Record<OrderStatus, ReactNode> = {
  'pending-cosign': filterOptionIcon(UserCheck),
  'pending-qa': filterOptionIcon(ClipboardCheck),
  returned: filterOptionIcon(Undo2),
  'to-be-sent': filterOptionIcon(PenLine),
  sent: filterOptionIcon(Send),
  signed: filterOptionIcon(CheckCircle2),
  voided: filterOptionIcon(XCircle),
};

export const orderTypeFilterIcon: Record<OrderType, ReactNode> = {
  interim: filterOptionIcon(FileText),
  supplemental: filterOptionIcon(FilePlus),
  '485': filterOptionIcon(ClipboardList),
  recert: filterOptionIcon(RefreshCcw),
  'cert-period-adjustment': filterOptionIcon(AlertTriangle),
};

export const orderFaxFilterIcon: Record<FaxStatus, ReactNode> = {
  'not-sent': filterOptionIcon(Printer),
  pending: filterOptionIcon(Clock),
  sent: filterOptionIcon(CheckCircle2),
  failed: filterOptionIcon(XCircle),
};

const PATIENT_STATUS_ICONS = {
  Active: CheckCircle2,
  Pending: Clock,
  NonAdmit: Ban,
} as const;

export function patientStatusFilterIcon(status: string): ReactNode {
  const Icon = PATIENT_STATUS_ICONS[status as keyof typeof PATIENT_STATUS_ICONS];
  return filterOptionIcon(Icon ?? UserRound);
}

export const periodStatusFilterIcon: Record<PeriodStatus, ReactNode> = {
  active: filterOptionIcon(CircleDot),
  completed: filterOptionIcon(CheckCircle2),
  discharged: filterOptionIcon(LogOut),
  inactive: filterOptionIcon(CircleOff),
};

export const serviceLineFilterIcon: Record<ServiceLine, ReactNode> = {
  HomeHealth: filterOptionIcon(SERVICE_LINE_DISPLAY.HomeHealth.icon),
  Hospice: filterOptionIcon(SERVICE_LINE_DISPLAY.Hospice.icon),
  HomeCare: filterOptionIcon(SERVICE_LINE_DISPLAY.HomeCare.icon),
};

export const branchFilterIcon: ReactNode = filterOptionIcon(MapPin);

export const clinicianFilterIcon: ReactNode = filterOptionIcon(Stethoscope);

const DISCIPLINE_ICONS: Record<string, LucideIcon> = {
  RN: Stethoscope,
  LVN: Stethoscope,
  PT: Activity,
  'PT-A': Activity,
  OT: ClipboardList,
  'OT-A': ClipboardList,
  ST: MessageSquare,
  MSW: UserRound,
  HHA: UserRound,
  SC: Heart,
  VOL: HandHeart,
};

export function therapyDisciplineFilterIcon(discipline: string): ReactNode {
  return filterOptionIcon(DISCIPLINE_ICONS[discipline] ?? Activity);
}

export function visitNoteDisciplineFilterIcon(discipline: string): ReactNode {
  return therapyDisciplineFilterIcon(discipline);
}

export const pocStatusFilterIcon: Record<PlanOfCareStatus, ReactNode> = {
  draft: filterOptionIcon(FileEdit),
  'awaiting-clinician-review': filterOptionIcon(ClipboardCheck),
  'awaiting-coding-review': filterOptionIcon(ClipboardList),
  'pending-physician': filterOptionIcon(PenLine),
  signed: filterOptionIcon(CheckCircle2),
  active: filterOptionIcon(CircleDot),
  'returned-to-clinician': filterOptionIcon(Undo2),
};

export const oasisPhaseFilterIcon: Record<OasisPhase, ReactNode> = {
  authoring: filterOptionIcon(FileEdit),
  'qa-review': filterOptionIcon(ClipboardCheck),
  locked: filterOptionIcon(Lock),
  transmitted: filterOptionIcon(Send),
  correction: filterOptionIcon(PenLine),
  terminal: filterOptionIcon(FileX),
};

export const attachmentRoutingStatusFilterIcon = {
  unrouted: filterOptionIcon(Inbox),
  routed: filterOptionIcon(Route),
  archived: filterOptionIcon(Archive),
} as const;

export const attachmentScopeFilterIcon: Record<AttachmentScope, ReactNode> = {
  patient: filterOptionIcon(UserRound),
  episode: filterOptionIcon(CalendarRange),
};

export const attachmentCategoryFilterIcon: Record<AttachmentCategory, ReactNode> = {
  'referral-packet': filterOptionIcon(Inbox),
  'f2f-encounter': filterOptionIcon(Stethoscope),
  'physician-order': filterOptionIcon(FileText),
  'insurance-card': filterOptionIcon(CreditCard),
  consent: filterOptionIcon(FileText),
  'signature-form': filterOptionIcon(PenLine),
  'advance-directive': filterOptionIcon(FileText),
  'lab-result': filterOptionIcon(FlaskConical),
  other: filterOptionIcon(FileText),
};

export const attachmentSourceFilterIcon: Record<AttachmentSource, ReactNode> = {
  fax: filterOptionIcon(Printer),
  upload: filterOptionIcon(Upload),
};

export const medicalRecordInclusionFilterIcon = {
  yes: filterOptionIcon(CheckCircle2),
  no: filterOptionIcon(CircleOff),
} as const;

export const clinicalTaskCategoryFilterIcon: Record<ClinicalTaskCategory, ReactNode> = {
  documentation: filterOptionIcon(ClipboardList),
  signatures: filterOptionIcon(PenLine),
  visits: filterOptionIcon(CalendarRange),
};

export const clinicalTaskResponsibleFilterIcon: Record<
  ClinicalTaskResponsiblePosition,
  ReactNode
> = {
  'Clinical Management': filterOptionIcon(Stethoscope),
  'Medical Records': filterOptionIcon(Inbox),
  'Coding Specialist': filterOptionIcon(ClipboardList),
  'Intake Coordinator': filterOptionIcon(UserPlus),
  Scheduler: filterOptionIcon(CalendarRange),
};

export const clinicalTaskAgeBucketFilterIcon: Record<ClinicalTaskAgeBucket, ReactNode> = {
  today: filterOptionIcon(Clock),
  '1-4': filterOptionIcon(Calendar),
  '5-9': filterOptionIcon(CalendarRange),
  '10+': filterOptionIcon(AlertTriangle),
};

export const patientRecordStatusFilterIcon = {
  active: filterOptionIcon(CheckCircle2),
  registered: filterOptionIcon(UserPlus),
  'non-admit': filterOptionIcon(Ban),
  archived: filterOptionIcon(Archive),
} as const;

export const payorCategoryFilterIcon = {
  Medicare: filterOptionIcon(Shield),
  Medicaid: filterOptionIcon(Building2),
  Commercial: filterOptionIcon(Briefcase),
  'Self-Pay': filterOptionIcon(UserRound),
} as const;

export const authorizationTypeFilterIcon = {
  Initial: filterOptionIcon(FilePlus),
  Continued: filterOptionIcon(RefreshCcw),
  Extension: filterOptionIcon(CalendarPlus),
} as const;

export const physicianStatusFilterIcon = {
  Active: filterOptionIcon(CheckCircle2),
  Inactive: filterOptionIcon(CircleOff),
} as const;

export const yesNoFilterIcon = {
  yes: filterOptionIcon(CheckCircle2),
  no: filterOptionIcon(CircleOff),
} as const;

export const activeInactiveFilterIcon = {
  active: filterOptionIcon(CheckCircle2),
  inactive: filterOptionIcon(CircleOff),
} as const;

export const orderAgeFilterIcon = {
  '7': filterOptionIcon(Clock),
  '14': filterOptionIcon(AlertTriangle),
} as const;

export const payorSourceFilterIcon: ReactNode = filterOptionIcon(CreditCard);
export const userNameFilterIcon: ReactNode = filterOptionIcon(UserRound);
export const specialtyFilterIcon: ReactNode = filterOptionIcon(Stethoscope);
export const payorTypeFilterIcon: ReactNode = filterOptionIcon(Tag);

export const attachmentDocumentTypeFilterIcon: Record<AttachmentType, ReactNode> = {
  FaceSheet: filterOptionIcon(FileText),
  ContinuityOfCare: filterOptionIcon(Route),
  Consent: filterOptionIcon(FileText),
  Authorization: filterOptionIcon(Shield),
  ExplanationOfBenefits: filterOptionIcon(FileText),
  SignedOrder: filterOptionIcon(PenLine),
  Contract: filterOptionIcon(FileText),
  PlanOfCare485: filterOptionIcon(ClipboardList),
  AdvanceDirective: filterOptionIcon(FileText),
  InsuranceCard: filterOptionIcon(CreditCard),
  PhysicianOrder: filterOptionIcon(FileText),
  FaceToFace: filterOptionIcon(Stethoscope),
  LabResult: filterOptionIcon(FlaskConical),
  ReferralPacket: filterOptionIcon(Inbox),
  Other: filterOptionIcon(FileText),
};

export const therapyReassessmentStatusFilterIcon: Record<
  TherapyReassessmentStatus,
  ReactNode
> = {
  overdue: filterOptionIcon(AlertTriangle),
  'due-soon': filterOptionIcon(AlertCircle),
  'on-track': filterOptionIcon(CheckCircle2),
  'no-visits': filterOptionIcon(FileX),
};

export const f2fSeverityFilterIcon: Record<F2fConsoleSeverityFilter, ReactNode> = {
  missing: filterOptionIcon(FileX),
  critical: filterOptionIcon(AlertCircle),
  warning: filterOptionIcon(AlertTriangle),
  ok: filterOptionIcon(Stethoscope),
};

const AUDIT_RESOURCE_TYPE_ICONS: Record<string, LucideIcon> = {
  Referral: UserPlus,
  Order: FileText,
  OasisAssessment: ClipboardCheck,
  HopeAssessment: ClipboardCheck,
  PlanOfCare: ClipboardList,
  Visit: Clock,
  Attachment: Inbox,
};

export function auditResourceTypeFilterIcon(type: string): ReactNode {
  return filterOptionIcon(AUDIT_RESOURCE_TYPE_ICONS[type] ?? FileText);
}

export const auditActionFilterIcon: Record<AuditAction, ReactNode> = {
  read: filterOptionIcon(Eye),
  create: filterOptionIcon(Plus),
  update: filterOptionIcon(FileEdit),
  delete: filterOptionIcon(XCircle),
  sign: filterOptionIcon(PenLine),
  cosign: filterOptionIcon(UserCheck),
  void: filterOptionIcon(XCircle),
  lock: filterOptionIcon(Lock),
  export: filterOptionIcon(Download),
  route: filterOptionIcon(Route),
  archive: filterOptionIcon(Archive),
};

/** Generic service-line row when the id is not a known {@link ServiceLine} enum. */
export function serviceLineFilterIconFor(id: string): ReactNode {
  return serviceLineFilterIcon[id as ServiceLine] ?? filterOptionIcon(Briefcase);
}
