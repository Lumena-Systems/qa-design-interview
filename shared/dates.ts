/**
 * Date-only helpers shared by the backend and the frontend (the frontend imports
 * them as `@shared/dates`; see the `shared-constants` rule). Dates are date-only
 * ISO strings (YYYY-MM-DD) compared at UTC midnight, so a result never shifts
 * with the viewer's clock time within a day. Keep this module browser-safe
 * (no Node imports).
 */

const MS_PER_DAY = 86_400_000;

/** Format a Date as a date-only ISO string (YYYY-MM-DD) at UTC. */
export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Add calendar days to a date-only ISO string (YYYY-MM-DD). */
export function addDaysIso(date: string, days: number): string {
  const parsed = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed)) throw new RangeError(`invalid ISO date: ${date}`);
  const result = new Date(parsed);
  result.setUTCDate(result.getUTCDate() + days);
  return toIsoDate(result);
}

/** Whole days from `from` to `to` (both YYYY-MM-DD); positive when `to` is later. NaN if unparseable. */
export function daysBetweenIso(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return Number.NaN;
  return Math.round((end - start) / MS_PER_DAY);
}
