import type { PatientChartCrumb } from './patient-chart-header';

export interface BreadcrumbNavigationSlice {
  /** The page currently mounted — appended to the trail on the next drill-in. */
  navigationCrumb: PatientChartCrumb | null;
  setNavigationCrumb: (crumb: PatientChartCrumb | null) => void;
}
