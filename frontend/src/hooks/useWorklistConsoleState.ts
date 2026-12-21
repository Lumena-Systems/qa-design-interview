import { useCallback, useRef } from 'react';

import type { FilterValues } from '@lumena/ui';

import { useUiStore } from '@/stores/useUiStore';
import type { WorklistConsoleScope, WorklistConsoleState } from '@/types';

const EMPTY_FILTER_VALUES: FilterValues = {};

export interface UseWorklistConsoleStateResult {
  search: string;
  setSearch: (search: string) => void;
  filterValues: FilterValues;
  setFilterValues: (filterValues: FilterValues) => void;
  groupByKey: string | null;
  setGroupByKey: (groupByKey: string | null) => void;
  reset: () => void;
}

/**
 * Worklist filter/search state in Zustand so drill-in navigation + Back preserves
 * the user's active filters (component useState is lost on unmount).
 */
export function useWorklistConsoleState(
  scope: WorklistConsoleScope,
  defaults: Partial<WorklistConsoleState> = {},
): UseWorklistConsoleStateResult {
  const stored = useUiStore((s) => s.worklistConsoles[scope]);
  const patchWorklistConsole = useUiStore((s) => s.patchWorklistConsole);
  const resetWorklistConsole = useUiStore((s) => s.resetWorklistConsole);
  const defaultsRef = useRef(defaults);
  defaultsRef.current = defaults;

  const search = stored?.search ?? defaults.search ?? '';
  const filterValues = stored?.filterValues ?? defaults.filterValues ?? EMPTY_FILTER_VALUES;
  const groupByKey = stored?.groupByKey ?? defaults.groupByKey ?? null;

  const setSearch = useCallback(
    (nextSearch: string) => patchWorklistConsole(scope, { search: nextSearch }),
    [scope, patchWorklistConsole],
  );

  const setFilterValues = useCallback(
    (nextFilterValues: FilterValues) =>
      patchWorklistConsole(scope, { filterValues: nextFilterValues }),
    [scope, patchWorklistConsole],
  );

  const setGroupByKey = useCallback(
    (nextGroupByKey: string | null) =>
      patchWorklistConsole(scope, { groupByKey: nextGroupByKey }),
    [scope, patchWorklistConsole],
  );

  const reset = useCallback(
    () => resetWorklistConsole(scope, defaultsRef.current),
    [scope, resetWorklistConsole],
  );

  return {
    search,
    setSearch,
    filterValues,
    setFilterValues,
    groupByKey,
    setGroupByKey,
    reset,
  };
}

/** Apply a deep-link seed only when the console has no persisted state yet. */
export function seedWorklistConsoleIfEmpty(
  scope: WorklistConsoleScope,
  seed: Partial<WorklistConsoleState>,
): void {
  if (useUiStore.getState().worklistConsoles[scope]) return;
  useUiStore.getState().patchWorklistConsole(scope, seed);
}
