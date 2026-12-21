import { ListFilter, RotateCcw, Search, X } from 'lucide-react';

import { Button, Input, MultiSelectFilter } from '@lumena/ui';

import type { WorklistFiltersBarProps } from '@/types';

export function WorklistFiltersBar({
  search,
  onSearchChange,
  searchPlaceholder,
  filterTitle,
  filterOptions,
  filterValues,
  onFilterValuesChange,
  countLabel,
  hideClearAll,
  onReset,
  disableReset,
  hideReset,
  trailing,
}: WorklistFiltersBarProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 px-6 pb-2 pt-3">
      <div className="relative w-72">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="h-8 pl-8 text-xs"
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {search && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onSearchChange('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <MultiSelectFilter
        title={filterTitle}
        icon={<ListFilter className="mr-2 size-4" />}
        options={filterOptions}
        value={filterValues}
        onValueChange={onFilterValuesChange}
        className="h-8 text-xs"
        hideClearAll={hideClearAll}
      />

      {countLabel ? (
        <span className="text-xs text-muted-foreground">{countLabel}</span>
      ) : null}

      {trailing}

      {!hideReset && (
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto h-8 gap-1.5 text-xs"
          onClick={onReset}
          disabled={disableReset}
          title="Reset all filters"
        >
          <RotateCcw className="size-3" />
          Reset
        </Button>
      )}
    </div>
  );
}
