import { HandHeart, Heart, Home } from 'lucide-react';

import { SERVICE_LINE_VALUES, type ServiceLine } from '@shared/service-line';
import type { ServiceLineDisplay } from '@/types';

/**
 * Single source of truth for service-line iconography and badge color.
 * Consumed by {@link ServiceLineBadge} and the filter rail's option icons so
 * the icon a clinician sees in a filter matches the one on the record badge.
 */
export const SERVICE_LINE_DISPLAY: Record<ServiceLine, ServiceLineDisplay> = {
  HomeHealth: {
    icon: Home,
    badgeClassName:
      'border-[#bae6fd] bg-[#f0f9ff] text-[#0369a1] dark:border-[#0c4a6e] dark:bg-[#082f49]/40 dark:text-[#7dd3fc]',
  },
  Hospice: {
    icon: Heart,
    badgeClassName:
      'border-[#ddd6fe] bg-[#f5f3ff] text-[#6d28d9] dark:border-[#4c1d95] dark:bg-[#2e1065]/40 dark:text-[#c4b5fd]',
  },
  HomeCare: {
    icon: HandHeart,
    badgeClassName:
      'border-[#fde68a] bg-[#fffbeb] text-[#b45309] dark:border-[#78350f] dark:bg-[#451a03]/40 dark:text-[#fcd34d]',
  },
};

/** Resolve the display config for a (possibly loosely-typed) service line. */
export function serviceLineDisplay(serviceLine: string): ServiceLineDisplay | undefined {
  for (const value of SERVICE_LINE_VALUES) {
    if (value === serviceLine) return SERVICE_LINE_DISPLAY[value];
  }
  return undefined;
}
