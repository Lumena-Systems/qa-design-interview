export const VISIT_RECURRENCE_PRESET_VALUES = [
  'none',
  'daily',
  'weekly',
  'weekdays',
  'monthly',
  'custom',
] as const;

export type VisitRecurrencePreset = (typeof VISIT_RECURRENCE_PRESET_VALUES)[number];

export const VISIT_RECURRENCE_INTERVAL_UNIT_VALUES = ['day', 'week'] as const;

export type VisitRecurrenceIntervalUnit = (typeof VISIT_RECURRENCE_INTERVAL_UNIT_VALUES)[number];

export const VISIT_RECURRENCE_END_TYPE_VALUES = ['never', 'on', 'after'] as const;

export type VisitRecurrenceEndType = (typeof VISIT_RECURRENCE_END_TYPE_VALUES)[number];

export const VISIT_RECURRENCE_END_SCOPE_VALUES = [
  'episode',
  'never',
  'days-7',
  'days-14',
  'days-30',
  'days-60',
  'days-90',
  'days-180',
  'days-365',
] as const;

export type VisitRecurrenceEndScope = (typeof VISIT_RECURRENCE_END_SCOPE_VALUES)[number];

export interface VisitRecurrenceRule {
  preset: VisitRecurrencePreset;
  interval: number;
  intervalUnit: VisitRecurrenceIntervalUnit;
  daysOfWeek: number[];
  endType: VisitRecurrenceEndType;
  endsOn?: string;
  endsAfterCount?: number;
  endScope?: VisitRecurrenceEndScope;
}
