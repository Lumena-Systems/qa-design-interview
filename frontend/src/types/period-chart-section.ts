import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';

import type { Period } from './period';
import type { Referral } from './app-referral';
import type { PeriodChartTasksBundle } from './period-chart-tasks';

/**
 * Sections rendered in the per-period chart drill-in. Mirrors the HCHB
 * Medical Records menu on the Clinical Input console — same surface
 * concepts, scoped to a single period. Stable string ids back the URL
 * (?section=…) so links can deep-link into a specific tab.
 */
export type PeriodChartSectionId =
  | 'snapshot'
  | 'allergies'
  | 'authorizations'
  | 'diagnoses'
  | 'physicians'
  | 'plan-of-care'
  | 'oasis'
  | 'orders'
  | 'visits'
  | 'medications'
  | 'wound-care'
  | 'coordination-notes'
  | 'hospitalizations'
  | 'face-to-face'
  | 'period-management'
  | 'period-attachments'
  | 'patient-profile'
  | 'vital-signs'
  | 'supplies'
  | 'qi-reports'
  | 'signature-forms'
  | 'calendar'
  | 'therapy-reassess';

export interface PeriodChartSectionContext {
  period: Period;
  referral: Referral;
  /** Pending clinical tasks for this period (Clinical Task Queue source). */
  periodTasks: PeriodChartTasksBundle;
}

export interface PeriodChartSectionDef {
  id: PeriodChartSectionId;
  label: string;
  icon: LucideIcon;
  /** Optional regulatory anchor shown beneath the title. */
  citation?: string;
  /**
   * Render component for this section. `null` marks a phase-2 stub so we
   * can render a uniform placeholder without conditional logic at the
   * call site.
   */
  Component: ComponentType<PeriodChartSectionContext> | null;
  /** Optional short description for the stub placeholder. */
  stubDescription?: string;
}

/** Group label for the left-rail nav. */
export interface PeriodChartSectionGroup {
  label: string;
  sections: readonly PeriodChartSectionDef[];
}
