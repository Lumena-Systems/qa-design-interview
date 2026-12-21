import { cn } from '@lumena/ui';

import type { WorklistPatientCellProps } from '@/types';
import { avatarSeedFromPatientName } from '@/utils/patient-avatar';

import { PatientAvatar } from './PatientAvatar';

/** Standard worklist patient column: portrait + display name (MRN lives in its own column). */
export function WorklistPatientCell({
  patientName,
  patient,
  referralId,
  mrn,
  gender,
  className,
}: WorklistPatientCellProps) {
  const seed =
    patient ?? avatarSeedFromPatientName(patientName, { referralId, mrn, gender });

  return (
    <div
      className={cn(
        'flex min-w-0 items-center gap-2 text-sm font-medium text-foreground',
        className,
      )}
    >
      <PatientAvatar patient={seed} size="sm" />
      <span className="min-w-0 truncate">{patientName}</span>
    </div>
  );
}
