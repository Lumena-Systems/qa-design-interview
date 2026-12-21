import type { StateCreator } from 'zustand';

import type { WorklistConsoleSlice, WorklistConsoleState } from '@/types';

const EMPTY_WORKLIST_CONSOLE_STATE: WorklistConsoleState = {
  search: '',
  filterValues: {},
  groupByKey: null,
};

function resolveWorklistConsoleState(
  defaults?: Partial<WorklistConsoleState>,
): WorklistConsoleState {
  return {
    search: defaults?.search ?? EMPTY_WORKLIST_CONSOLE_STATE.search,
    filterValues: defaults?.filterValues ?? EMPTY_WORKLIST_CONSOLE_STATE.filterValues,
    groupByKey: defaults?.groupByKey ?? EMPTY_WORKLIST_CONSOLE_STATE.groupByKey,
  };
}

export const createWorklistConsoleSlice: StateCreator<WorklistConsoleSlice> = (set) => ({
  worklistConsoles: {},

  patchWorklistConsole: (scope, partial) =>
    set((s) => {
      const current = s.worklistConsoles[scope] ?? EMPTY_WORKLIST_CONSOLE_STATE;
      return {
        worklistConsoles: {
          ...s.worklistConsoles,
          [scope]: { ...current, ...partial },
        },
      };
    }),

  resetWorklistConsole: (scope, defaults) =>
    set((s) => ({
      worklistConsoles: {
        ...s.worklistConsoles,
        [scope]: resolveWorklistConsoleState(defaults),
      },
    })),
});
