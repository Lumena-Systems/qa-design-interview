import type { LucideIcon } from 'lucide-react';

/** Icon + badge color treatment for a single service line. */
export interface ServiceLineDisplay {
  icon: LucideIcon;
  /** Tailwind border/background/text classes for the outline badge. */
  badgeClassName: string;
}

export interface ServiceLineBadgeProps {
  /** Service-line identifier (`HomeHealth` | `Hospice` | `HomeCare`). */
  serviceLine: string;
  className?: string;
}
