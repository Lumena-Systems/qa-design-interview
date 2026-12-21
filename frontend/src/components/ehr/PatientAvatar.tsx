

import { cn } from '@lumena/ui';

import type { PatientAvatarSeed, PatientAvatarSize } from '@/types';
import { patientDisplayName } from '@/utils/patient-avatar';

const SIZE_CLASS: Record<PatientAvatarSize, string> = {
  xs: 'size-5 text-[9px]',
  sm: 'size-7 text-[10px]',
  md: 'size-9 text-xs',
  lg: 'size-12 text-sm',
};

const FALLBACK_COLORS = [
  'bg-[#e0f2fe] text-[#075985] dark:bg-[#0c4a6e]/40 dark:text-[#7dd3fc]',
  'bg-[#d1fae5] text-[#065f46] dark:bg-[#064e3b]/40 dark:text-[#6ee7b7]',
  'bg-[#ede9fe] text-[#5b21b6] dark:bg-[#4c1d95]/40 dark:text-[#c4b5fd]',
  'bg-[#fef3c7] text-[#78350f] dark:bg-[#78350f]/40 dark:text-[#fcd34d]',
  'bg-[#ffe4e6] text-[#9f1239] dark:bg-[#881337]/40 dark:text-[#fda4af]',
];

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function PatientAvatar({
  patient,
  size = 'sm',
  className,
}: {
  patient: PatientAvatarSeed;
  size?: PatientAvatarSize;
  className?: string;
}) {
  const name = patientDisplayName(patient);
  const colorIdx =
    name.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % FALLBACK_COLORS.length;

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold',
        SIZE_CLASS[size],
        FALLBACK_COLORS[colorIdx],
        className,
      )}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}
