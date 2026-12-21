import type { ReactNode } from 'react';

import type { ClinicalTask } from './clinical-domain';
import type { PeriodChartSectionId } from './period-chart-section';

/** Clinical tasks scoped to one period chart, with section routing. */
export interface PeriodChartTasksBundle {
  /** Tasks for this period (same source as Clinical Task Queue). */
  all: ClinicalTask[];
  /** Pending count per left-rail section id. */
  counts: Partial<Record<PeriodChartSectionId, number>>;
  forSection: (sectionId: PeriodChartSectionId) => ClinicalTask[];
  activate: (task: ClinicalTask) => void;
}

export interface PeriodPendingTasksPanelProps {
  tasks: ClinicalTask[];
  onActivate: (task: ClinicalTask) => void;
  title?: string;
  /** Optional body (e.g. grouped task hub); default is a flat task list. */
  children?: ReactNode;
  /** Collapsed by default when false. */
  defaultExpanded?: boolean;
}

