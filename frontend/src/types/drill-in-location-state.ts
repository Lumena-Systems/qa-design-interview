import type { PatientChartCrumb } from './patient-chart-header';

/** Router location state for drill-in pages that support an explicit back target. */
export interface DrillInLocationState {
  /**
   * Full ancestor trail from in-app navigation — each entry is a page the user
   * actually visited. Never put PHI in labels.
   */
  trail?: PatientChartCrumb[];
  returnTo?: string;
  /** Human-readable label for the parent breadcrumb — e.g. "QA Center", "Period Chart". */
  returnLabel?: string;
}
