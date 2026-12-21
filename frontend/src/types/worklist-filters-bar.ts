import type { ReactNode } from 'react';
import type { FilterOption, FilterValues } from '@lumena/ui';

export interface WorklistFiltersBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  filterTitle: string;
  filterOptions: FilterOption[];
  filterValues: FilterValues;
  onFilterValuesChange: (value: FilterValues) => void;
  countLabel?: string;
  /** Hide the inline "Clear all filters" text button rendered by the filter dropdown. */
  hideClearAll?: boolean;
  onReset?: () => void;
  disableReset?: boolean;
  /** Hide the Reset button (e.g. when a console supplies its own right-aligned action). */
  hideReset?: boolean;
  /** Extra controls between the count label and Reset (e.g. Include inactivated). */
  trailing?: ReactNode;
}
