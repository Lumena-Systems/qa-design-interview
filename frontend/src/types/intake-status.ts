import type { StatusGlyphVariant } from '@/components/ehr/StatusGlyph';
import type { StatusToneColor } from '@/utils/status-tone';

/**
 * Granular intake workflow status for a referral.
 *
 * Ordering mirrors the real home-health intake lifecycle:
 * Incoming → Pending → On Hold → Accepted → Scheduled → Active → Rejected/Archived
 */
export type IntakeStatus =
  | 'incoming'    // Newly received, not yet reviewed
  | 'pending'     // Being processed; form incomplete or under review
  | 'on-hold'     // Awaiting information (insurance, clinical, etc.)
  | 'accepted'    // Clinically accepted — requires 100% form completion
  | 'scheduled'   // SOC visit booked — requires 100% form completion
  | 'active'      // Patient admitted and receiving care
  | 'rejected';   // Non-admit, declined, or archived — terminal state

/** Statuses that require the form to be 100% complete before they can be set. */
export const COMPLETION_REQUIRED_STATUSES: ReadonlySet<IntakeStatus> = new Set([
  'accepted',
  'scheduled',
  'active',
]);

export interface IntakeStatusControlProps {
  referralId: string;
  currentStatus: IntakeStatus;
  completionPercent: number;
}

export interface IntakeStatusMeta {
  label: string;
  /** Lifecycle glyph (Linear-style progress dial) — see StatusGlyph. */
  glyph: StatusGlyphVariant;
  /** Glyph hex color — inline because status hues sit outside the curated theme palette. */
  glyphColor: string;
  /** Shared status tone (status-tone.ts) — drives chip tints via statusBadgeTone(tone). */
  tone: StatusToneColor;
  /** Tailwind classes for the compact badge (bg + text + border). */
  badgeCn: string;
  /** Tailwind class for the dot/icon color. */
  colorCn: string;
  /** Tailwind classes for queue tab count pill. */
  pillCn: string;
}

export const INTAKE_STATUS_META: Record<IntakeStatus, IntakeStatusMeta> = {
  incoming: {
    label: 'Incoming',
    glyph: 'open',
    glyphColor: '#3b82f6',
    tone: 'blue',
    badgeCn:
      'bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe] hover:bg-[#dbeafe] dark:bg-[#172554]/50 dark:text-[#93c5fd] dark:border-[#1e40af] dark:hover:bg-[#1e3a8a]/50',
    colorCn: 'text-[#2563eb] dark:text-[#60a5fa]',
    pillCn: 'bg-[#dbeafe] text-[#1d4ed8] dark:bg-[#172554] dark:text-[#93c5fd]',
  },
  pending: {
    label: 'Pending',
    glyph: 'quarter',
    glyphColor: '#f59e0b',
    tone: 'amber',
    badgeCn:
      'bg-[#fffbeb] text-[#b45309] border-[#fde68a] hover:bg-[#fef3c7] dark:bg-[#451a03]/50 dark:text-[#fcd34d] dark:border-[#92400e] dark:hover:bg-[#78350f]/50',
    colorCn: 'text-[#d97706] dark:text-[#fbbf24]',
    pillCn: 'bg-[#fef3c7] text-[#b45309] dark:bg-[#451a03] dark:text-[#fcd34d]',
  },
  'on-hold': {
    label: 'On Hold',
    glyph: 'paused',
    glyphColor: '#f97316',
    tone: 'orange',
    badgeCn:
      'bg-[#fff7ed] text-[#c2410c] border-[#fed7aa] hover:bg-[#ffedd5] dark:bg-[#431407]/50 dark:text-[#fdba74] dark:border-[#9a3412] dark:hover:bg-[#7c2d12]/50',
    colorCn: 'text-[#ea580c] dark:text-[#fb923c]',
    pillCn: 'bg-[#ffedd5] text-[#c2410c] dark:bg-[#431407] dark:text-[#fdba74]',
  },
  accepted: {
    label: 'Accepted',
    glyph: 'half',
    glyphColor: '#16a34a',
    tone: 'green',
    badgeCn:
      'bg-[#f0fdf4] text-[#15803d] border-[#bbf7d0] hover:bg-[#dcfce7] dark:bg-[#052e16]/50 dark:text-[#86efac] dark:border-[#166534] dark:hover:bg-[#14532d]/50',
    colorCn: 'text-[#16a34a] dark:text-[#4ade80]',
    pillCn: 'bg-[#dcfce7] text-[#15803d] dark:bg-[#052e16] dark:text-[#86efac]',
  },
  scheduled: {
    label: 'Scheduled',
    glyph: 'threeQuarter',
    glyphColor: '#6366f1',
    tone: 'indigo',
    badgeCn:
      'bg-[#eef2ff] text-[#4338ca] border-[#c7d2fe] hover:bg-[#e0e7ff] dark:bg-[#1e1b4b]/50 dark:text-[#a5b4fc] dark:border-[#3730a3] dark:hover:bg-[#312e81]/50',
    colorCn: 'text-[#4f46e5] dark:text-[#818cf8]',
    pillCn: 'bg-[#e0e7ff] text-[#4338ca] dark:bg-[#1e1b4b] dark:text-[#a5b4fc]',
  },
  active: {
    label: 'Active',
    glyph: 'complete',
    glyphColor: '#10b981',
    tone: 'emerald',
    badgeCn:
      'bg-[#ecfdf5] text-[#047857] border-[#a7f3d0] hover:bg-[#d1fae5] dark:bg-[#022c22]/50 dark:text-[#6ee7b7] dark:border-[#065f46] dark:hover:bg-[#064e3b]/50',
    colorCn: 'text-[#059669] dark:text-[#34d399]',
    pillCn: 'bg-[#d1fae5] text-[#047857] dark:bg-[#022c22] dark:text-[#6ee7b7]',
  },
  rejected: {
    label: 'Rejected / Archived',
    glyph: 'canceled',
    glyphColor: '#94a3b8',
    tone: 'slate',
    badgeCn:
      'bg-[#f8fafc] text-[#475569] border-[#e2e8f0] hover:bg-[#f1f5f9] dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700 dark:hover:bg-gray-700',
    colorCn: 'text-[#64748b] dark:text-gray-400',
    pillCn: 'bg-[#f1f5f9] text-[#475569] dark:bg-gray-800 dark:text-gray-400',
  },
};

/** Tab groups shown in the queue. Each group is a separate tab. */
export const INTAKE_STATUS_TABS: ReadonlyArray<IntakeStatus | 'all'> = [
  'all',
  'incoming',
  'pending',
  'on-hold',
  'accepted',
  'scheduled',
  'active',
  'rejected',
];

/** Kanban board columns — same lifecycle order as tabs, without the aggregate "all" tab. */
export const INTAKE_KANBAN_COLUMNS: ReadonlyArray<IntakeStatus> = [
  'incoming',
  'pending',
  'on-hold',
  'accepted',
  'scheduled',
  'active',
  'rejected',
];
