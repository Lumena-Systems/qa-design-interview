import type { AdvanceDirective } from './advance-directive';
import type { PatientAvatarSeed } from './patient-avatar';

/** One breadcrumb segment on the header's app row. `to` makes it a router link. */
export interface PatientChartCrumb {
  label: string;
  to?: string;
}

export interface PatientChartHeaderProps {
  patientName: string;
  patient?: PatientAvatarSeed;
  mrn: string | undefined;
  dob: string | undefined;
  /**
   * Administrative sex (OASIS-E2 A0810). Rendered as an identity field when
   * provided. Optional so existing callers that don't carry it are unaffected.
   */
  sex?: string;
  serviceLineLabel: string;
  /**
   * Breadcrumb trail on the app row — names the page ("Visit Notes / Visit
   * Note — Jun 6, 2026"). The last crumb is the current page and renders
   * non-clickable in the foreground color.
   */
  breadcrumbs: PatientChartCrumb[];
  /**
   * Patient's advance directive record. Drives the chart-wide DNR badge so
   * every clinical surface — even read-only chart shells — surfaces DNR
   * status without forcing the caller to wrap in a `FormProvider`.
   */
  advanceDirective?: AdvanceDirective;
  /**
   * Document lifecycle status (StatusIndicator). Renders on the action bar —
   * beside the workflow verbs that change it — when `actionBar` is present;
   * otherwise at the right end of the patient band.
   */
  statusBadge?: React.ReactNode;
  /**
   * Document context on the right side of the patient band — a single muted
   * inline line (e.g. "MSW · Routine Visit · Martinez, Elena MSW"). Values
   * carry their own context; no LABEL/value columns.
   */
  contextMeta?: React.ReactNode;
  /**
   * Record-scoped actions on the patient band — use when status + a few CTAs
   * still fit comfortably; prefer `actionBar` for full workflows.
   */
  actions?: React.ReactNode;
  /**
   * Optional action-bar row for workflow CTAs (Actions menu, Save, Sign, …).
   * Status renders on its left edge so state sits beside the verbs that
   * advance it. Mutually exclusive with `actions`.
   */
  actionBar?: React.ReactNode;
  /** Note count for the bell badge. Falsy hides it. */
  notesCount?: number;
  /**
   * When true, renders a "Bill Hold" warning chip on the patient band.
   * Set when a `verify-signed-docs-med-release` task is open past SOC.
   */
  billHold?: boolean;
  /** When set, renders a "Print medical record" action button on the app row. */
  onPrintMedicalRecord?: () => void;
  /**
   * When set, the patient identity chip (avatar + name) becomes a clickable
   * link — typically to the patient master page. Hovered name renders
   * underlined to telegraph the link affordance.
   */
  onPatientClick?: () => void;
}
