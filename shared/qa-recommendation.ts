/**
 * The recommended configuration for a check — the curated default an agency is
 * choosing to keep or override. Shared by the backend (governance: a reason is
 * required only when an override diverges from the recommendation; the eval
 * pipeline logs when calibration shifts it) and the frontend (the "(Recommended)"
 * tag and the conditional-reason rule). One definition, imported on the frontend
 * via `@shared/qa-recommendation`; see the `shared-constants` rule.
 */

import type { CheckEnforcement } from './qa-check-catalog.js';
import type { CalibrationStatus } from './qa-judge-eval.js';
import type { FindingSeverity, GatePolicy } from './qa-policy.js';

/**
 * The recommended gate policy for a check. Calibration-aware for `llm_rubric`
 * judges — `advisory` until the judge is calibration-`eligible`, then the
 * `override_with_reason` ceiling (an LLM judge can never recommend `hard_block`).
 * Every deterministic check recommends its global default.
 *
 * `calStatus` is the latest calibration run's status, or null when a judge has
 * never been evaluated (treated as not-yet-eligible → `advisory`).
 */
export function recommendedGatePolicy(
  runnerType: string,
  globalDefault: GatePolicy,
  calStatus: CalibrationStatus | null,
): GatePolicy {
  if (runnerType !== 'llm_rubric') return globalDefault;
  return calStatus === 'eligible' ? 'override_with_reason' : 'advisory';
}

/** The governed fields an override can change — the ones the reason rule covers. */
export interface GovernedConfig {
  gatePolicy: GatePolicy;
  enforcement: CheckEnforcement;
  severity: FindingSeverity;
}

/**
 * The recommended governed config for a check: gate policy is calibration-aware
 * (see {@link recommendedGatePolicy}); enforcement and severity recommend the
 * check's shipped defaults. `defaults` is the global CheckDefinition baseline.
 */
export function recommendedConfig(
  runnerType: string,
  defaults: GovernedConfig,
  calStatus: CalibrationStatus | null,
): GovernedConfig {
  return {
    gatePolicy: recommendedGatePolicy(runnerType, defaults.gatePolicy, calStatus),
    enforcement: defaults.enforcement,
    severity: defaults.severity,
  };
}

/**
 * True when the resulting config differs from the recommendation in any governed
 * field — a divergent change that requires a documented reason. Adopting the
 * recommendation (every governed field equal) requires no reason. This is the
 * single source of truth for the reason rule, enforced on the server and mirrored
 * in the side panel's submit gate.
 */
export function divergesFromRecommendation(
  target: GovernedConfig,
  recommended: GovernedConfig,
): boolean {
  return (
    target.gatePolicy !== recommended.gatePolicy ||
    target.enforcement !== recommended.enforcement ||
    target.severity !== recommended.severity
  );
}
