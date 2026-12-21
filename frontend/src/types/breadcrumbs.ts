import type { PatientChartCrumb } from './patient-chart-header';

export interface BreadcrumbsProps {
  crumbs: PatientChartCrumb[];
  /**
   * When true, the item whose kind is 'current' renders nothing.
   * The ChevronRight separator before it still renders, leaving a trailing
   * "›" that bridges to the page title rendered by the top bar.
   * When crumbs would render nothing at all, the component returns null.
   */
  hideCurrentLabel?: boolean;
}
