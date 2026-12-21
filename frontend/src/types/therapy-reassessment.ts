// The therapy disciplines are the single cross-package source of truth in
// @shared/disciplines (mirrors the backend THERAPY_DISCIPLINES constant).
import type { TherapyDisciplineCode as TherapyDiscipline } from '@shared/disciplines';

export type { TherapyDiscipline };

export type TherapyReassessmentStatus =
  | 'no-visits'
  | 'on-track'
  | 'due-soon'
  | 'overdue';

export interface TherapyReassessmentRow {
  referralId: string;
  patientName: string;
  mrn?: string;
  discipline: TherapyDiscipline;
  lastVisitAt?: string;
  daysSinceLastVisit?: number;
  daysUntilDeadline?: number;
  status: TherapyReassessmentStatus;
  branch?: string;
  primaryClinicianId?: string;
  primaryClinicianName?: string;
}
