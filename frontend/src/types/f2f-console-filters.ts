import type { FilterValues } from '@lumena/ui';

export type F2fConsoleSeverityFilter = 'missing' | 'critical' | 'warning' | 'ok';

export const F2F_CONSOLE_FILTER_KEYS = {
  severity: 'severity',
} as const;

export interface F2fConsoleResolvedFilters {
  search: string;
  severities: F2fConsoleSeverityFilter[];
}

export interface F2fConsoleFiltersState {
  search: string;
  filterValues: FilterValues;
}

export const DEFAULT_F2F_CONSOLE_FILTERS: F2fConsoleFiltersState = {
  search: '',
  filterValues: {},
};

export interface F2fConsoleFiltersBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  filterValues: FilterValues;
  onFilterValuesChange: (value: FilterValues) => void;
  activeFilterCount: number;
  onReset: () => void;
  disableReset: boolean;
}
