/**
 * Shared light + dark Tailwind classes for status chips and tone icon wells.
 * Mirrors the pattern in intake-status.ts so badges stay readable on bg-card.
 */

export type StatusToneColor =
  | 'amber'
  | 'blue'
  | 'emerald'
  | 'green'
  | 'indigo'
  | 'orange'
  | 'purple'
  | 'red'
  | 'rose'
  | 'sky'
  | 'slate'
  | 'teal'
  | 'violet';

const BADGE_TONES: Record<StatusToneColor, string> = {
  amber:
    'border-[#fde68a] bg-[#fffbeb] text-[#b45309] dark:bg-[#451a03]/40 dark:border-[#92400e]/60 dark:text-[#fcd34d]',
  blue:
    'border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8] dark:bg-[#172554]/40 dark:border-[#1e40af]/60 dark:text-[#93c5fd]',
  emerald:
    'border-[#a7f3d0] bg-[#ecfdf5] text-[#047857] dark:bg-[#022c22]/40 dark:border-[#065f46]/60 dark:text-[#6ee7b7]',
  green:
    'border-[#bbf7d0] bg-[#f0fdf4] text-[#15803d] dark:bg-[#052e16]/40 dark:border-[#166534]/60 dark:text-[#86efac]',
  indigo:
    'border-[#c7d2fe] bg-[#eef2ff] text-[#4338ca] dark:bg-[#1e1b4b]/40 dark:border-[#3730a3]/60 dark:text-[#a5b4fc]',
  orange:
    'border-[#fed7aa] bg-[#fff7ed] text-[#c2410c] dark:bg-[#431407]/40 dark:border-[#9a3412]/60 dark:text-[#fdba74]',
  purple:
    'border-purple-200 bg-purple-50 text-purple-700 dark:bg-purple-1000/40 dark:border-purple-800/60 dark:text-purple-300',
  red:
    'border-red-200 bg-red-50 text-red-700 dark:bg-[#450a0a]/40 dark:border-red-800/60 dark:text-red-300',
  rose:
    'border-[#fecdd3] bg-[#fff1f2] text-[#be123c] dark:bg-[#4c0519]/40 dark:border-[#9f1239]/60 dark:text-[#fda4af]',
  sky:
    'border-[#bae6fd] bg-[#f0f9ff] text-[#0369a1] dark:bg-[#082f49]/40 dark:border-[#075985]/60 dark:text-[#7dd3fc]',
  slate:
    'border-[#e2e8f0] bg-[#f8fafc] text-[#475569] dark:bg-[#020617]/40 dark:border-[#334155]/60 dark:text-[#cbd5e1]',
  teal:
    'border-[#99f6e4] bg-[#f0fdfa] text-[#0f766e] dark:bg-[#042f2e]/40 dark:border-[#115e59]/60 dark:text-[#5eead4]',
  violet:
    'border-[#ddd6fe] bg-[#f5f3ff] text-[#6d28d9] dark:bg-[#2e1065]/40 dark:border-[#5b21b6]/60 dark:text-[#c4b5fd]',
};

const ICON_TONES: Record<StatusToneColor, string> = {
  amber:
    'bg-[#fffbeb] text-[#d97706] border-[#fde68a] dark:bg-[#f59e0b]/15 dark:text-[#fcd34d] dark:border-[#92400e]/60',
  blue:
    'bg-[#eff6ff] text-[#2563eb] border-[#bfdbfe] dark:bg-[#3b82f6]/15 dark:text-[#93c5fd] dark:border-[#1e40af]/60',
  emerald:
    'bg-[#ecfdf5] text-[#059669] border-[#a7f3d0] dark:bg-[#10b981]/15 dark:text-[#6ee7b7] dark:border-[#065f46]/60',
  green:
    'bg-[#f0fdf4] text-[#16a34a] border-[#bbf7d0] dark:bg-[#22c55e]/15 dark:text-[#86efac] dark:border-[#166534]/60',
  indigo:
    'bg-[#eef2ff] text-[#4f46e5] border-[#c7d2fe] dark:bg-[#6366f1]/15 dark:text-[#a5b4fc] dark:border-[#3730a3]/60',
  orange:
    'bg-[#fff7ed] text-[#c2410c] border-[#fed7aa] dark:bg-[#f97316]/15 dark:text-[#fdba74] dark:border-[#9a3412]/60',
  purple:
    'bg-purple-50 text-purple-600 border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-800/60',
  red:
    'bg-red-50 text-red-600 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-800/60',
  rose:
    'bg-[#fff1f2] text-[#e11d48] border-[#fecdd3] dark:bg-[#f43f5e]/15 dark:text-[#fda4af] dark:border-[#9f1239]/60',
  sky:
    'bg-[#f0f9ff] text-[#0284c7] border-[#bae6fd] dark:bg-[#0ea5e9]/15 dark:text-[#7dd3fc] dark:border-[#075985]/60',
  slate:
    'bg-[#f8fafc] text-[#334155] border-[#e2e8f0] dark:bg-[#64748b]/15 dark:text-[#cbd5e1] dark:border-[#334155]/60',
  teal:
    'bg-[#f0fdfa] text-[#0d9488] border-[#99f6e4] dark:bg-[#14b8a6]/15 dark:text-[#5eead4] dark:border-[#115e59]/60',
  violet:
    'bg-[#f5f3ff] text-[#6d28d9] border-[#ddd6fe] dark:bg-[#8b5cf6]/15 dark:text-[#c4b5fd] dark:border-[#5b21b6]/60',
};

const OUTLINE_BADGE_TONES: Record<StatusToneColor, string> = {
  amber:
    'border-[#fbbf24] text-[#b45309] dark:border-[#f59e0b]/60 dark:text-[#fcd34d] dark:bg-[#451a03]/30',
  blue:
    'border-[#3b82f6] text-[#2563eb] dark:border-[#3b82f6]/60 dark:text-[#93c5fd] dark:bg-[#172554]/30',
  emerald:
    'border-[#10b981] text-[#047857] dark:border-[#10b981]/60 dark:text-[#6ee7b7] dark:bg-[#022c22]/30',
  green:
    'border-[#22c55e] text-[#16a34a] dark:border-[#22c55e]/60 dark:text-[#86efac] dark:bg-[#052e16]/30',
  indigo:
    'border-[#6366f1] text-[#4f46e5] dark:border-[#6366f1]/60 dark:text-[#a5b4fc] dark:bg-[#1e1b4b]/30',
  orange:
    'border-[#fb923c] text-[#c2410c] dark:border-[#f97316]/60 dark:text-[#fdba74] dark:bg-[#431407]/30',
  purple:
    'border-purple-400 text-purple-600 dark:border-purple-500/60 dark:text-purple-300 dark:bg-purple-1000/30',
  red:
    'border-red-300 text-red-600 dark:border-red-500/60 dark:text-red-300 dark:bg-[#450a0a]/30',
  rose:
    'border-[#f43f5e] text-[#e11d48] dark:border-[#f43f5e]/60 dark:text-[#fda4af] dark:bg-[#4c0519]/30',
  sky:
    'border-[#7dd3fc] text-[#0284c7] dark:border-[#0ea5e9]/60 dark:text-[#7dd3fc] dark:bg-[#082f49]/30',
  slate:
    'border-[#94a3b8] text-[#475569] dark:border-[#64748b]/60 dark:text-[#cbd5e1] dark:bg-[#020617]/30',
  teal:
    'border-[#14b8a6] text-[#0d9488] dark:border-[#14b8a6]/60 dark:text-[#5eead4] dark:bg-[#042f2e]/30',
  violet:
    'border-[#8b5cf6] text-[#7c3aed] dark:border-[#8b5cf6]/60 dark:text-[#c4b5fd] dark:bg-[#2e1065]/30',
};

/**
 * Mid-scale hex per tone — drives StatusGlyph dials and CategoryDot swatches,
 * which color SVG shapes directly instead of tinting a pill container.
 */
export const STATUS_TONE_HEX: Record<StatusToneColor, string> = {
  amber: '#f59e0b',
  blue: '#3b82f6',
  emerald: '#10b981',
  green: '#16a34a',
  indigo: '#6366f1',
  orange: '#f97316',
  purple: '#9333ea',
  red: '#dc2626',
  rose: '#e11d48',
  sky: '#0ea5e9',
  slate: '#94a3b8',
  teal: '#14b8a6',
  violet: '#8b5cf6',
};

/** Filled status badge (border + background + text). */
export function statusBadgeTone(color: StatusToneColor): string {
  return BADGE_TONES[color];
}

/** Compact icon well inside KPI tiles and summary cards. */
export function statusIconTone(color: StatusToneColor): string {
  return ICON_TONES[color];
}

/** Outline status badge with subtle dark fill. */
export function statusOutlineBadgeTone(color: StatusToneColor): string {
  return OUTLINE_BADGE_TONES[color];
}
