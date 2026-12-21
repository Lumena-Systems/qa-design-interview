import type { ReactNode } from 'react';

export type NumberRangeFilter = { min?: number; max?: number };
export type DateRangeFilter = { from?: string; to?: string };
export type FilterValue = string[] | NumberRangeFilter | DateRangeFilter;
export type FilterValues = Record<string, FilterValue>;

export interface FilterOption {
  id: string;
  label: string;
  icon?: ReactNode;
  /** Filter input type. Defaults to 'select' (discrete checkbox list). */
  type?: 'select' | 'number' | 'date' | 'text';
  options?: FilterOption[];
  count?: number | string;
  /** Called when discrete (select) filter values change. */
  onChange?: (selectedIds: string[]) => void;
  /** Called when a range (number or date) filter value changes. */
  onRangeChange?: (range: NumberRangeFilter | DateRangeFilter) => void;
  onClick?: () => void;
  /** Quick preset buttons for date range filters. */
  quickPresets?: Array<{
    label: string;
    getDates: () => { from: Date; to: Date };
  }>;
}

export interface TableFilterConfig {
  columnId: string;
  label: string;
  icon?: ReactNode;
  options: Array<{
    id: string;
    label: string;
    icon?: ReactNode;
    count?: number | string;
  }>;
}

export interface MultiSelectFilterProps {
  title?: string;
  icon?: ReactNode;
  options: FilterOption[];
  value?: FilterValues;
  onValueChange?: (value: FilterValues) => void;
  className?: string;
  align?: 'start' | 'center' | 'end';
  /**
   * When set, drives the trigger badge count. When omitted, the count is derived
   * from non-empty filter dimensions in `value`.
   */
  activeFilterCount?: number;
  /** Hide the inline "Clear all filters" text button (e.g. when the console has its own reset). */
  hideClearAll?: boolean;
}
