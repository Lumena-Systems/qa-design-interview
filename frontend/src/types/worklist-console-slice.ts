import type { FilterValues } from '@lumena/ui';

/** Filter/search/group-by state for a worklist console, keyed by scope in the UI store. */
export interface WorklistConsoleState {
  search: string;
  filterValues: FilterValues;
  groupByKey: string | null;
}

/**
 * Arbitrary scope string per console (e.g. `qa-center`, `charges`). Survives route
 * changes so Back restores the last filter set without putting PHI in the URL.
 */
export type WorklistConsoleScope = string;

export interface WorklistConsoleSlice {
  worklistConsoles: Partial<Record<WorklistConsoleScope, WorklistConsoleState>>;
  patchWorklistConsole: (
    scope: WorklistConsoleScope,
    partial: Partial<WorklistConsoleState>,
  ) => void;
  resetWorklistConsole: (
    scope: WorklistConsoleScope,
    defaults?: Partial<WorklistConsoleState>,
  ) => void;
}
