import type { CheckRunnerType } from '@shared/qa-check-catalog';

export const CHECK_TYPE_META: Record<CheckRunnerType, { label: string; description: string }> = {
  presence: { label: 'Presence', description: 'Require an artifact or field to exist.' },
  timeliness_window: { label: 'Timeliness window', description: 'Compare an event against a required deadline.' },
  cadence: { label: 'Cadence', description: 'Require recurring work within a schedule.' },
  cross_artifact_consistency: { label: 'Cross-artifact consistency', description: 'Compare information across documents.' },
  quantified_threshold: { label: 'Quantified threshold', description: 'Evaluate a measure against a numeric threshold.' },
  eol_visit_pattern: { label: 'End-of-life visit pattern', description: 'Evaluate visit activity near end of life.' },
  note_status_rollup: { label: 'Note status rollup', description: 'Evaluate completion across a group of notes.' },
  llm_rubric: { label: 'LLM rubric', description: 'Judge narrative documentation against a rubric.' },
};

export const DEFAULT_CHECK_PARAMS: Record<CheckRunnerType, Record<string, unknown>> = {
  presence: { artifactType: 'visit_note', mustBeNonEmpty: true },
  timeliness_window: { anchorEvent: 'visit_date', targetEvent: 'signed_date', windowDays: 2 },
  cadence: { event: 'skilled_nursing_visit', windowStartDay: 0, windowEndDay: 14, recurrenceDays: 14 },
  cross_artifact_consistency: { sourceArtifact: 'plan_of_care', comparedArtifact: 'visit_note', rule: 'ordered disciplines match documented visits' },
  quantified_threshold: { measure: 'pps_change', comparator: 'delta', threshold: 10, trendWindowDays: 30 },
  eol_visit_pattern: { windowDays: 7, requiredRoles: ['RN', 'MSW'], minVisits: 2 },
  note_status_rollup: { statusesConsideredComplete: ['signed', 'cosigned', 'amended'], periodScope: 'audit_period' },
  llm_rubric: { rubric: 'Does the documentation support the stated clinical conclusion?', rubricVersion: 1, scale: 'binary' },
};
