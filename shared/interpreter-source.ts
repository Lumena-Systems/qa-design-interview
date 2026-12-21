export const INTERPRETER_SOURCE_VALUES = [
  'NA',
  'Family',
  'Friend',
  'ProfessionalServiceRequested',
  'Other',
] as const;

export type InterpreterSource = (typeof INTERPRETER_SOURCE_VALUES)[number];

/** Display labels for the interpreter-source checkboxes and the read-only view. */
export const INTERPRETER_SOURCE_LABELS: Record<InterpreterSource, string> = {
  NA: 'No interpreter needed',
  Family: 'Family',
  Friend: 'Friend',
  ProfessionalServiceRequested: 'Professional Interpreter Service Requested',
  Other: 'Other',
};
