import type { PatientAvatarSeed } from '@/types';

export function patientDisplayName(patient: PatientAvatarSeed): string {
  const first = patient.firstName?.trim() || 'Patient';
  const last = patient.lastName?.trim() || '';
  return last ? `${first} ${last}` : first;
}

export function avatarSeedFromPatientName(
  patientName: string,
  ids?: { referralId?: string; mrn?: string; gender?: string },
): PatientAvatarSeed {
  const trimmed = patientName.trim();
  let firstName: string;
  let lastName: string;
  if (trimmed.includes(',')) {
    const [last, first] = trimmed.split(',').map((part) => part.trim());
    lastName = last ?? '';
    firstName = first ?? trimmed;
  } else {
    const parts = trimmed.split(/\s+/).filter(Boolean);
    firstName = parts[0] ?? trimmed;
    lastName = parts.length > 1 ? parts[parts.length - 1]! : '';
  }
  return {
    id: ids?.mrn ?? ids?.referralId,
    firstName,
    lastName,
    gender: ids?.gender,
  };
}

export function toPatientAvatarSeed(source: {
  id?: string;
  mrn?: string;
  firstName?: string;
  lastName?: string;
  gender?: string;
}): PatientAvatarSeed {
  return {
    id: source.mrn ?? source.id,
    firstName: source.firstName,
    lastName: source.lastName,
    gender: source.gender,
  };
}
