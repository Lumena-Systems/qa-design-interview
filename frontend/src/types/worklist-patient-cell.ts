import type { PatientAvatarSeed } from './patient-avatar';

export interface WorklistPatientCellProps {
  patientName: string;
  patient?: PatientAvatarSeed;
  referralId?: string;
  mrn?: string;
  gender?: string;
  className?: string;
}

export interface WorklistMrnCellProps {
  mrn?: string | null;
  className?: string;
}
