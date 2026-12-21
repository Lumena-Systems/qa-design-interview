import type { DrillInLocationState, PatientChartCrumb } from '@/types';

import { isSafeDrillInReturnTo } from './drill-in-navigation';

/** Max crumbs on the app row before middle segments collapse into a menu. */
export const BREADCRUMB_MAX_VISIBLE = 4;

function isSafeCrumb(crumb: PatientChartCrumb): boolean {
  return crumb.to ? isSafeDrillInReturnTo(crumb.to) : true;
}

/** Ancestor crumbs carried in router state from prior in-app navigation. */
export function resolveBreadcrumbTrail(state: unknown): PatientChartCrumb[] {
  const drillIn = state as DrillInLocationState | null;

  if (drillIn?.trail?.length) {
    return drillIn.trail.filter((crumb) => crumb.label && isSafeCrumb(crumb));
  }

  const returnTo = drillIn?.returnTo;
  if (returnTo && isSafeDrillInReturnTo(returnTo)) {
    return [
      {
        label: drillIn?.returnLabel ?? 'Back',
        to: returnTo,
      },
    ];
  }

  return [];
}

/** Router state for the next drill-in — extends the trail with the current page. */
export function buildDrillInNavigateState(
  fromState: unknown,
  parentPage: PatientChartCrumb,
): DrillInLocationState {
  const ancestors = resolveBreadcrumbTrail(fromState);
  if (!parentPage.to || !isSafeDrillInReturnTo(parentPage.to)) {
    return { trail: ancestors };
  }

  return { trail: [...ancestors, parentPage] };
}

export type RenderableBreadcrumb =
  | { kind: 'link'; crumb: PatientChartCrumb }
  | { kind: 'current'; label: string }
  | { kind: 'ellipsis'; hidden: PatientChartCrumb[] };

/** Collapse long trails for the header app row while keeping ends reachable. */
export function buildRenderableBreadcrumbs(crumbs: PatientChartCrumb[]): RenderableBreadcrumb[] {
  if (crumbs.length === 0) return [];

  if (crumbs.length <= BREADCRUMB_MAX_VISIBLE) {
    return crumbs.map((crumb, index) =>
      index === crumbs.length - 1
        ? { kind: 'current' as const, label: crumb.label }
        : { kind: 'link' as const, crumb },
    );
  }

  const first = crumbs[0]!;
  const hidden = crumbs.slice(1, -2);
  const tail = crumbs.slice(-2);

  const items: RenderableBreadcrumb[] = [
    { kind: 'link', crumb: first },
    { kind: 'ellipsis', hidden },
  ];

  for (let index = 0; index < tail.length; index += 1) {
    const crumb = tail[index]!;
    const isLast = index === tail.length - 1;
    items.push(isLast ? { kind: 'current', label: crumb.label } : { kind: 'link', crumb });
  }

  return items;
}
