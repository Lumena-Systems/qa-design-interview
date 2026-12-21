/**
 * The single fail-mode control + mapping shared by every surface that lets a
 * reviewer set how a check affects the claim: the check detail page
 * (CheckOverrideForm) and the agent checks list (AgentChecksList). Living in one
 * module is the point — the control and the mapping cannot drift between surfaces.
 *
 * One knob, three modes:
 *   Off        → enforcement 'disabled' (not evaluated)
 *   Advisory   → enforcement 'active' + gatePolicy 'advisory' (flagged, never holds)
 *   Hold claim → enforcement 'active' + gatePolicy 'override_with_reason'
 *                (holds the claim; a clinician may proceed with a documented reason —
 *                 a judge can never hard-block)
 *
 * There is intentionally no shadow/evaluate mode: a check that runs is always
 * evaluated.
 */

import { cn } from '@lumena/ui';

import type { EffectiveCheckRow } from '@shared/qa-check-catalog';
import type { FindingSeverity, GatePolicy } from '@shared/qa-policy';

import type { UpsertOverrideBody } from '@/api';

import { enforcementState, type CheckEnforcementState } from './check-catalog-format';

/** The form's editable draft — the values a reviewer can change before saving. */
export interface OverrideDraft {
  enabled: boolean;
  severity: FindingSeverity;
  gatePolicy: GatePolicy;
  /** Tri-state enforcement (active | evaluate | disabled). */
  enforcement: CheckEnforcementState;
}

/**
 * Pure: build the override request body from the row's resolved baseline and the
 * reviewer's draft. Only fields the reviewer actually changed are sent; unchanged
 * fields are omitted so they keep inheriting the global default (CheckOverride
 * stores only the delta). `draft` is `Partial` so callers can set just the axes
 * they touch; an absent field is treated as "unchanged" and never emitted.
 */
export function buildOverrideBody(
  row: EffectiveCheckRow,
  draft: Partial<OverrideDraft>,
): UpsertOverrideBody {
  const body: UpsertOverrideBody = {};
  if (draft.enabled !== undefined && draft.enabled !== row.enabled) body.enabled = draft.enabled;
  if (draft.severity !== undefined && draft.severity !== row.severity) body.severity = draft.severity;
  if (draft.gatePolicy !== undefined && draft.gatePolicy !== row.gatePolicy) {
    body.gatePolicy = draft.gatePolicy;
  }
  // Enforcement is the safety-critical tri-state (active | evaluate | disabled).
  // Only emitted when the reviewer changed it from the row's resolved value.
  if (draft.enforcement !== undefined && draft.enforcement !== enforcementState(row)) {
    body.enforcement = draft.enforcement;
  }
  return body;
}

// ── The fail-mode control ───────────────────────────────────────────────────

export type FailMode = 'off' | 'advisory' | 'hold';

export const FAIL_MODES: { value: FailMode; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'advisory', label: 'Advisory' },
  { value: 'hold', label: 'Hold claim' },
];

/** Derive the current mode from a resolved row (enforcement + gate policy). */
export function rowFailMode(row: EffectiveCheckRow): FailMode {
  if (enforcementState(row) === 'disabled') return 'off';
  return row.gatePolicy === 'advisory' ? 'advisory' : 'hold';
}

/**
 * The single mode → override-delta mapping, used by BOTH the side panel and the
 * agent checks list so the two surfaces persist a mode change identically.
 */
export function failModeBody(row: EffectiveCheckRow, mode: FailMode): UpsertOverrideBody {
  return mode === 'off'
    ? buildOverrideBody(row, { enforcement: 'disabled' })
    : buildOverrideBody(row, {
        enforcement: 'active',
        gatePolicy: mode === 'hold' ? 'override_with_reason' : 'advisory',
      });
}

/**
 * The side-by-side segmented control. `size='md'` is the full-width side-panel
 * variant; `size='sm'` is the compact inline variant for list rows. The selected
 * segment uses the primary highlight in both so they read identically.
 */
export function FailModeControl({
  value,
  onChange,
  size = 'md',
  disabled = false,
}: {
  value: FailMode;
  onChange: (next: FailMode) => void;
  size?: 'sm' | 'md';
  disabled?: boolean;
}) {
  const sm = size === 'sm';
  return (
    <div
      role="group"
      aria-label="Enforcement"
      className={cn(
        'flex rounded-md border border-border/60 bg-muted/30',
        sm ? 'shrink-0 gap-0.5 p-0.5' : 'w-full gap-1 p-1',
      )}
    >
      {FAIL_MODES.map((mode) => {
        const isSelected = value === mode.value;
        return (
          <button
            key={mode.value}
            type="button"
            disabled={disabled}
            aria-pressed={isSelected}
            onClick={() => onChange(mode.value)}
            className={cn(
              'rounded font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
              sm ? 'px-2 py-0.5 text-[11px]' : 'flex-1 px-3 py-1.5 text-sm',
              isSelected
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {mode.label}
          </button>
        );
      })}
    </div>
  );
}
