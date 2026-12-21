/**
 * Pure, render-free presentation + filtering helpers for the Check Catalog.
 *
 * Everything here is a pure function over plain data so it can be unit-tested
 * directly (the app has no jsdom / @testing-library — we test logic, not DOM).
 * The catalog page and drawer consume the results.
 */

import type { EffectiveCheckRow } from '@shared/qa-check-catalog';
import type { GatePolicy } from '@shared/qa-policy';
import type { CalibrationRubric } from '@/api';
import type { CalibrationStatus } from '@shared/qa-judge-eval';

// ── Gate-policy presentation ────────────────────────────────────────────────

/** Tone keys reused across the catalog (same vocabulary as calibration-format). */
export type GateTone = 'critical' | 'warning' | 'neutral';

export interface GatePolicyChip {
  /** Short list-level label. */
  label: string;
  /** One-line plain-language meaning for the radio cards / tooltips. */
  meaning: string;
  tone: GateTone;
  /** Tailwind classes for the small list chip. */
  chipClass: string;
  /** Tri-color dot class for the row leading indicator. */
  dotClass: string;
}

/**
 * Pure: the display chip for a gate policy.
 *  - hard_block        → red    (holds the claim, no override)
 *  - override_with_reason → amber (holds the claim, clinician may proceed w/ reason — the ceiling)
 *  - advisory          → gray   (flagged for review, never holds the claim)
 */
export function gatePolicyChip(policy: GatePolicy): GatePolicyChip {
  switch (policy) {
    case 'hard_block':
      return {
        label: 'Hard block',
        meaning: 'Gates billing — submit is disabled, no override',
        tone: 'critical',
        chipClass: 'bg-red-100 text-red-800',
        dotClass: 'bg-red-500',
      };
    case 'override_with_reason':
      return {
        label: 'Hold claim',
        meaning: 'Holds the claim — a clinician may proceed with a documented reason',
        tone: 'warning',
        chipClass: 'bg-amber-100 text-amber-800',
        dotClass: 'bg-amber-500',
      };
    case 'advisory':
      return {
        label: 'Advisory',
        meaning: 'Flagged for review — never holds the claim',
        tone: 'neutral',
        chipClass: 'bg-muted text-muted-foreground',
        dotClass: 'bg-muted-foreground/50',
      };
  }
}

/**
 * Pure: the clinical-safety ceiling for a runner type. An `llm_rubric` judge can
 * never `hard_block` — its ceiling is `override_with_reason`. Any other runner
 * may take any policy. Used to disable the hard_block radio card for judges.
 */
export function gatePolicyCeiling(runnerType: string): GatePolicy {
  return runnerType === 'llm_rubric' ? 'override_with_reason' : 'hard_block';
}

/** Pure: is `policy` permitted for this runner given the ceiling? */
export function isGatePolicyAllowed(runnerType: string, policy: GatePolicy): boolean {
  if (runnerType === 'llm_rubric' && policy === 'hard_block') return false;
  return true;
}

// ── Check enforcement state (tri-state presentation) ────────────────────────

/**
 * The presentational enforcement state of a check.
 *
 * The persisted model now carries a first-class tri-state `enforcement`
 * (active | evaluate | disabled) on the resolved row. `evaluate` is SHADOW: the
 * check runs and is recorded ("would have fired") but never gates billing.
 */
export type CheckEnforcementState = 'active' | 'evaluate' | 'disabled';

/**
 * Derive the tri-state from the resolved row. Prefers the explicit `enforcement`
 * field; falls back to the binary `enabled` flag for any row that predates it
 * (honest degradation — never invents `evaluate`).
 */
export function enforcementState(
  row: Pick<EffectiveCheckRow, 'enabled'> & Partial<Pick<EffectiveCheckRow, 'enforcement'>>,
): CheckEnforcementState {
  if (row.enforcement) return row.enforcement;
  return row.enabled ? 'active' : 'disabled';
}

export interface EnforcementDisplay {
  label: string;
  dotClass: string;
}

export function enforcementDisplay(state: CheckEnforcementState): EnforcementDisplay {
  switch (state) {
    case 'active':
      return { label: 'Active', dotClass: 'bg-green-500' };
    case 'evaluate':
      return { label: 'Evaluate (shadow)', dotClass: 'bg-sky-500' };
    case 'disabled':
      return { label: 'Disabled', dotClass: 'bg-muted-foreground/40' };
  }
}

// ── Override-state facet ────────────────────────────────────────────────────

export const OVERRIDE_STATE_VALUES = ['overridden', 'base_changed', 'inherited'] as const;
export type OverrideState = (typeof OVERRIDE_STATE_VALUES)[number];

export const OVERRIDE_STATE_LABEL: Record<OverrideState, string> = {
  overridden: 'Overridden',
  base_changed: 'Base changed',
  inherited: 'Inherited',
};

/**
 * Pure: which override-state facets a row matches. A row can match more than one
 * (an overridden row whose base changed matches both `overridden` and
 * `base_changed`). A clean global default matches only `inherited`.
 */
export function overrideStatesForRow(
  row: Pick<EffectiveCheckRow, 'isOverridden' | 'isStale'>,
): OverrideState[] {
  const states: OverrideState[] = [];
  if (row.isOverridden) states.push('overridden');
  if (row.isStale) states.push('base_changed');
  if (!row.isOverridden) states.push('inherited');
  return states;
}

// ── Faceted filtering ───────────────────────────────────────────────────────

export interface CatalogFilters {
  /** Free text matched (case-insensitively) against label / instrumentItem / citationId. */
  query: string;
  runnerTypes: ReadonlySet<string>;
  severities: ReadonlySet<string>;
  gatePolicies: ReadonlySet<string>;
  overrideStates: ReadonlySet<OverrideState>;
}

export function emptyFilters(): CatalogFilters {
  return {
    query: '',
    runnerTypes: new Set(),
    severities: new Set(),
    gatePolicies: new Set(),
    overrideStates: new Set(),
  };
}

/** Pure: does this row pass the free-text query? Empty query matches everything. */
export function matchesQuery(row: EffectiveCheckRow, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q.length === 0) return true;
  const haystacks = [row.label, row.instrumentItem ?? '', row.citationId ?? ''];
  return haystacks.some((h) => h.toLowerCase().includes(q));
}

/** Pure: does this row pass every active facet + the query? */
export function matchesFilters(row: EffectiveCheckRow, filters: CatalogFilters): boolean {
  if (!matchesQuery(row, filters.query)) return false;
  if (filters.runnerTypes.size > 0 && !filters.runnerTypes.has(row.runnerType)) return false;
  if (filters.severities.size > 0 && !filters.severities.has(row.severity)) return false;
  if (filters.gatePolicies.size > 0 && !filters.gatePolicies.has(row.gatePolicy)) return false;
  if (filters.overrideStates.size > 0) {
    const states = overrideStatesForRow(row);
    if (!states.some((s) => filters.overrideStates.has(s))) return false;
  }
  return true;
}

/** Pure: apply all filters, preserving input order. */
export function filterRows(rows: EffectiveCheckRow[], filters: CatalogFilters): EffectiveCheckRow[] {
  return rows.filter((r) => matchesFilters(r, filters));
}

/** Pure: total active facet selections + (query ? 1 : 0). Drives the "Clear all". */
export function activeFilterCount(filters: CatalogFilters): number {
  return (
    (filters.query.trim().length > 0 ? 1 : 0) +
    filters.runnerTypes.size +
    filters.severities.size +
    filters.gatePolicies.size +
    filters.overrideStates.size
  );
}

// ── Calibration lookups (memoized maps replace O(n·m) per-row find) ─────────

/** Pure: build a checkId → latest CalibrationStatus map once per catalog render,
 * replacing the per-row O(n·m) `find()` over the calibration list. */
export function calibrationStatusMap(
  rubrics: CalibrationRubric[] | undefined,
): Map<string, CalibrationStatus> {
  const map = new Map<string, CalibrationStatus>();
  for (const r of rubrics ?? []) {
    const status = r.latestRun?.status;
    if (status) map.set(r.checkId, status);
  }
  return map;
}

/** Pure: build a checkId → CalibrationRubric map once per catalog render. Feeds
 * the drawer's calibration evidence + promote path without a per-open scan. */
export function rubricByCheckMap(
  rubrics: CalibrationRubric[] | undefined,
): Map<string, CalibrationRubric> {
  const map = new Map<string, CalibrationRubric>();
  for (const r of rubrics ?? []) map.set(r.checkId, r);
  return map;
}

// ── Activity log phrasing ───────────────────────────────────────────────────

/** The minimal shape of a change-log entry the activity feed needs to phrase. */
export interface ActivityEntryLike {
  action: 'create' | 'update' | 'enable' | 'disable' | 'override' | 'rubric_edit' | 'recommendation';
  toValue: unknown;
  actorStaffId: string;
}

export interface ActivityDescription {
  /** The feed item author — "System" for automated calibration events. */
  actor: string;
  /** One line describing what changed (no actor prefix — actor is the author). */
  summary: string;
  /** True for automated events (recommendation shifts), styled distinctly. */
  system: boolean;
}

function gateLabel(value: unknown): string {
  return typeof value === 'string' ? gatePolicyChip(value as GatePolicy).label : String(value);
}

/**
 * Pure: turn a change-log entry into a comments-and-events phrasing for the
 * activity feed. System recommendation shifts read "Eval calibrated —
 * recommendation changed to X"; a user override lists the governed fields it set,
 * or reads "Reset to the recommended defaults" when it clears every override
 * (adopting the recommendation). The reason, when present, is rendered by the
 * component as the entry's body — never folded in here.
 */
export function describeChangeLogEntry(entry: ActivityEntryLike): ActivityDescription {
  const system = entry.actorStaffId === 'system';
  const actor = system ? 'System' : entry.actorStaffId;
  const to = (entry.toValue ?? {}) as Record<string, unknown>;

  switch (entry.action) {
    case 'recommendation':
      return { actor, system, summary: `Eval calibrated — recommendation changed to ${gateLabel(to['gatePolicy'])}` };
    case 'create':
      return { actor, system, summary: 'Created this check' };
    case 'enable':
      return { actor, system, summary: 'Enabled the check' };
    case 'disable':
      return { actor, system, summary: 'Disabled the check' };
    case 'rubric_edit':
      return { actor, system, summary: 'Edited the rubric' };
    case 'override': {
      const parts: string[] = [];
      if (to['gatePolicy'] != null) parts.push(`gate policy → ${gateLabel(to['gatePolicy'])}`);
      if (to['enforcement'] != null) parts.push(`enforcement → ${String(to['enforcement'])}`);
      if (to['severity'] != null) parts.push(`severity → ${String(to['severity'])}`);
      if (to['enabled'] === false) parts.push('status → off');
      return {
        actor,
        system,
        summary: parts.length > 0 ? `Set ${parts.join(', ')}` : 'Reset to the recommended defaults',
      };
    }
    default:
      return { actor, system, summary: 'Updated the check' };
  }
}
