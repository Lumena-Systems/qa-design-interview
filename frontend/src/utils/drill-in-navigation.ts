import type { DrillInLocationState } from '@/types';

import { buildDrillInNavigateState, resolveBreadcrumbTrail } from './navigation-breadcrumbs';

/** Only in-app relative paths — blocks open redirects via crafted state. */
export function isSafeDrillInReturnTo(path: string): boolean {
  return (path === '/app' || path.startsWith('/app/')) && !path.includes('://');
}

/**
 * Resolve the drill-in back target from router state, falling back to the
 * page's natural parent. The target rides invisible location state only —
 * never the URL — so a pasted link reads as a cold entry with no fake history.
 */
export function resolveDrillInReturnTo(state: unknown, fallback: string): string {
  const trail = resolveBreadcrumbTrail(state);
  const lastTrailTarget = trail.at(-1)?.to;
  if (lastTrailTarget && isSafeDrillInReturnTo(lastTrailTarget)) {
    return lastTrailTarget;
  }

  const fromState = (state as DrillInLocationState | null)?.returnTo;
  if (fromState && isSafeDrillInReturnTo(fromState)) {
    return fromState;
  }

  return fallback;
}

/** Pathname + router state for drill-in navigation with a session-scoped back target. */
export function drillInNavigateTarget(
  pathname: string,
  returnTo: string,
  returnLabel?: string,
  fromState?: unknown,
): { pathname: string; state: DrillInLocationState } {
  const parentLabel = returnLabel ?? 'Back';
  return {
    pathname,
    state: buildDrillInNavigateState(fromState, { label: parentLabel, to: returnTo }),
  };
}
