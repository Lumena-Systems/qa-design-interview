'use client';

import * as React from 'react';
import { SearchIcon, FilterIcon, XIcon } from 'lucide-react';
import type { Table as TanStackTable } from '@tanstack/react-table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from './dropdown-menu';
import { Button } from './button';
import { Calendar } from './calendar';
import { cn } from '../../utils';

import type {
  DateRangeFilter,
  FilterOption,
  FilterValues,
  MultiSelectFilterProps,
  NumberRangeFilter,
  TableFilterConfig,
} from './multi-select-filter.types';
export type {
  DateRangeFilter,
  FilterOption,
  FilterValue,
  FilterValues,
  MultiSelectFilterProps,
  NumberRangeFilter,
  TableFilterConfig,
} from './multi-select-filter.types';

/**
 * Creates filter options that are bound to a TanStack table's column filters.
 * Each filter category maps to a column, and selecting options will update
 * the column's filter value.
 */
export function createTableFilterOptions<TData>(
  table: TanStackTable<TData>,
  configs: TableFilterConfig[],
): FilterOption[] {
  return configs.map((config) => ({
    id: config.columnId,
    label: config.label,
    icon: config.icon,
    options: config.options.map((opt) => ({
      id: opt.id,
      label: opt.label,
      icon: opt.icon,
      count: opt.count,
    })),
    onChange: (selectedIds: string[]) => {
      const column = table.getColumn(config.columnId);
      if (column) {
        column.setFilterValue(selectedIds.length > 0 ? selectedIds : undefined);
      }
    },
  }));
}

/**
 * Gets the current filter values from a TanStack table as a Record<columnId, selectedIds[]>.
 * Use this to keep the MultiSelectFilter in sync with the table's filter state.
 */
export function getTableFilterValues<TData>(
  table: TanStackTable<TData>,
  columnIds: string[],
): Record<string, string[]> {
  const result: Record<string, string[]> = {};

  for (const columnId of columnIds) {
    const column = table.getColumn(columnId);
    if (column) {
      const filterValue = column.getFilterValue();
      if (Array.isArray(filterValue)) {
        result[columnId] = filterValue as string[];
      } else if (typeof filterValue === 'string') {
        result[columnId] = [filterValue];
      }
    }
  }

  return result;
}

export function countActiveFilterDimensions(values: FilterValues): number {
  let n = 0;
  for (const entry of Object.values(values)) {
    if (Array.isArray(entry) && entry.length > 0) n += 1;
    else if (
      entry &&
      typeof entry === 'object' &&
      !Array.isArray(entry) &&
      Object.values(entry).some((x) => x !== undefined && x !== '')
    ) {
      n += 1;
    }
  }
  return n;
}

export function MultiSelectFilter({
  title = 'Filter',
  icon = <FilterIcon className="h-4 w-4" />,
  options,
  value,
  onValueChange,
  className,
  align = 'start',
  activeFilterCount: activeFilterCountProp,
  hideClearAll = false,
}: MultiSelectFilterProps) {
  const [internalValue, setInternalValue] = React.useState<FilterValues>({});

  const selectedValues = value !== undefined ? value : internalValue;

  const handleToggle = React.useCallback(
    (parentId: string, childId: string) => {
      const currentSelected = selectedValues[parentId];
      const currentArray = Array.isArray(currentSelected)
        ? currentSelected
        : [];
      const isSelected = currentArray.includes(childId);

      const newSelected = isSelected
        ? currentArray.filter((id) => id !== childId)
        : [...currentArray, childId];

      const newValue: FilterValues = {
        ...selectedValues,
        [parentId]: newSelected,
      };

      if (value === undefined) {
        setInternalValue(newValue);
      }
      onValueChange?.(newValue);

      const findParent = (opts: FilterOption[]): FilterOption | undefined => {
        for (const opt of opts) {
          if (opt.id === parentId) return opt;
          if (opt.options) {
            const found = findParent(opt.options);
            if (found) return found;
          }
        }
        return undefined;
      };

      const parentOption = findParent(options);
      if (parentOption?.onChange) {
        parentOption.onChange(newSelected);
      }
    },
    [selectedValues, value, onValueChange, options],
  );

  const handleClearFilter = React.useCallback(
    (filterId: string) => {
      const newValue: FilterValues = { ...selectedValues };

      const findOption = (opts: FilterOption[]): FilterOption | undefined => {
        for (const opt of opts) {
          if (opt.id === filterId) return opt;
          if (opt.options) {
            const found = findOption(opt.options);
            if (found) return found;
          }
        }
        return undefined;
      };

      const filterOption = findOption(options);

      // Clear the matched option and every descendant from the value map,
      // then fire their callbacks so external state stays in sync.
      if (filterOption) {
        const all = collectDescendants(filterOption);
        for (const desc of all) {
          delete newValue[desc.id];
        }
        if (value === undefined) {
          setInternalValue(newValue);
        }
        onValueChange?.(newValue);
        for (const desc of all) {
          if (desc.onChange) desc.onChange([]);
          if (desc.onRangeChange) desc.onRangeChange({});
        }
      } else {
        delete newValue[filterId];
        if (value === undefined) {
          setInternalValue(newValue);
        }
        onValueChange?.(newValue);
      }
    },
    [selectedValues, value, onValueChange, options],
  );

  const handleRangeChange = React.useCallback(
    (filterId: string, range: NumberRangeFilter | DateRangeFilter) => {
      const isEmpty = Object.values(range).every(
        (v) => v === undefined || v === '' || v === null,
      );

      const newValue: FilterValues = { ...selectedValues };
      if (isEmpty) {
        delete newValue[filterId];
      } else {
        newValue[filterId] = range;
      }

      if (value === undefined) {
        setInternalValue(newValue);
      }
      onValueChange?.(newValue);

      const findOption = (opts: FilterOption[]): FilterOption | undefined => {
        for (const opt of opts) {
          if (opt.id === filterId) return opt;
          if (opt.options) {
            const found = findOption(opt.options);
            if (found) return found;
          }
        }
        return undefined;
      };

      const filterOption = findOption(options);
      if (filterOption?.onRangeChange) {
        filterOption.onRangeChange(range);
      }
    },
    [selectedValues, value, onValueChange, options],
  );

  const handleClearAll = React.useCallback(() => {
    const newValue: FilterValues = {};
    if (value === undefined) {
      setInternalValue(newValue);
    }
    onValueChange?.(newValue);

    const clearOptionCallbacks = (opts: FilterOption[]) => {
      for (const opt of opts) {
        for (const desc of collectDescendants(opt)) {
          desc.onChange?.([]);
          desc.onRangeChange?.({});
        }
      }
    };
    clearOptionCallbacks(options);
  }, [value, onValueChange, options]);

  const handleChipsChange = React.useCallback(
    (filterId: string, chips: string[]) => {
      const newValue: FilterValues = { ...selectedValues };
      if (chips.length === 0) {
        delete newValue[filterId];
      } else {
        newValue[filterId] = chips;
      }

      if (value === undefined) {
        setInternalValue(newValue);
      }
      onValueChange?.(newValue);

      const findOption = (opts: FilterOption[]): FilterOption | undefined => {
        for (const opt of opts) {
          if (opt.id === filterId) return opt;
          if (opt.options) {
            const found = findOption(opt.options);
            if (found) return found;
          }
        }
        return undefined;
      };

      const filterOption = findOption(options);
      if (filterOption?.onChange) {
        filterOption.onChange(chips);
      }
    },
    [selectedValues, value, onValueChange, options],
  );

  const derivedActiveCount = countActiveFilterDimensions(selectedValues);
  const activeFilterCount =
    activeFilterCountProp !== undefined
      ? activeFilterCountProp
      : derivedActiveCount;
  const showClearAll =
    activeFilterCountProp !== undefined
      ? activeFilterCount > 0
      : hasAnyActiveFilters(selectedValues);

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className={cn('gap-2 bg-card', className)}>
            <span className="inline-flex shrink-0 items-center">{icon}</span>
            <span className="inline-flex items-center gap-1.5">
              {title}
              {activeFilterCount > 0 && (
                <span
                  className="flex size-5 min-w-5 items-center justify-center rounded-full bg-primary px-0.5 text-[11px] font-semibold leading-none text-primary-foreground"
                  aria-hidden
                >
                  {activeFilterCount}
                </span>
              )}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={align}
          className="w-[240px] p-0"
          sideOffset={8}
        >
          <RecursiveFilterMenu
            items={options}
            selectedValues={selectedValues}
            onToggle={handleToggle}
            onRangeChange={handleRangeChange}
            onChipsChange={handleChipsChange}
            onItemClick={(item) => item.onClick?.()}
            onClearFilter={handleClearFilter}
          />
        </DropdownMenuContent>
      </DropdownMenu>
      {showClearAll && !hideClearAll && (
        <button
          type="button"
          className="text-xs text-muted-foreground transition-colors hover:text-foreground"
          onClick={handleClearAll}
        >
          Clear all filters
        </button>
      )}
    </div>
  );
}

// =============================================================================
// RANGE INPUT PANELS
// =============================================================================

const INPUT_CLASS =
  'flex h-8 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm outline-none placeholder:text-muted-foreground focus:ring-1 focus:ring-ring';

function NumberRangeInputPanel({
  value,
  onChange,
  onClose,
}: {
  value: NumberRangeFilter;
  onChange: (range: NumberRangeFilter) => void;
  onClose?: () => void;
}) {
  const [draft, setDraft] = React.useState<NumberRangeFilter>(value);

  // Keep draft in sync if the committed value is reset externally (e.g. "Clear")
  React.useEffect(() => {
    setDraft(value);
  }, [value.min, value.max]);

  const isDirty = draft.min !== value.min || draft.max !== value.max;

  const handleApply = () => {
    onChange(draft);
    onClose?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Enter') handleApply();
  };

  return (
    <div className="p-3 space-y-3">
      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Min</label>
        <input
          type="number"
          className={INPUT_CLASS}
          placeholder="No minimum"
          value={draft.min ?? ''}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              min: e.target.value !== '' ? Number(e.target.value) : undefined,
            }))
          }
          onKeyDown={handleKeyDown}
          onClick={(e) => e.stopPropagation()}
        />
      </div>
      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Max</label>
        <input
          type="number"
          className={INPUT_CLASS}
          placeholder="No maximum"
          value={draft.max ?? ''}
          onChange={(e) =>
            setDraft((d) => ({
              ...d,
              max: e.target.value !== '' ? Number(e.target.value) : undefined,
            }))
          }
          onKeyDown={handleKeyDown}
          onClick={(e) => e.stopPropagation()}
        />
      </div>
      <button
        className={`w-full h-8 rounded-md text-xs font-medium transition-colors ${
          isDirty
            ? 'bg-primary text-primary-foreground hover:bg-primary/90'
            : 'bg-muted text-muted-foreground cursor-default'
        }`}
        onClick={(e) => {
          e.stopPropagation();
          handleApply();
        }}
        disabled={!isDirty}
      >
        Apply
      </button>
    </div>
  );
}

function toISODateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseLocalDate(iso: string | undefined): Date | undefined {
  if (!iso) return undefined;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function DateRangeInputPanel({
  value,
  onChange,
  onClose,
  quickPresets,
}: {
  value: DateRangeFilter;
  onChange: (range: DateRangeFilter) => void;
  onClose?: () => void;
  quickPresets?: Array<{
    label: string;
    getDates: () => { from: Date; to: Date };
  }>;
}) {
  const [draftFrom, setDraftFrom] = React.useState<Date | undefined>(
    parseLocalDate(value.from),
  );
  const [draftTo, setDraftTo] = React.useState<Date | undefined>(
    parseLocalDate(value.to),
  );

  React.useEffect(() => {
    setDraftFrom(parseLocalDate(value.from));
    setDraftTo(parseLocalDate(value.to));
  }, [value.from, value.to]);

  const draftFromStr = draftFrom ? toISODateString(draftFrom) : undefined;
  const draftToStr = draftTo ? toISODateString(draftTo) : undefined;
  const isDirty = draftFromStr !== value.from || draftToStr !== value.to;

  const handleApply = () => {
    onChange({ from: draftFromStr, to: draftToStr });
    onClose?.();
  };

  const handleSelect = (range: { from?: Date; to?: Date } | undefined) => {
    setDraftFrom(range?.from);
    setDraftTo(range?.to);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDraftFrom(undefined);
    setDraftTo(undefined);
  };

  const formatLabel = (d: Date | undefined) =>
    d
      ? d.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : '—';

  return (
    <div className="p-2 space-y-2" onClick={(e) => e.stopPropagation()}>
      {quickPresets && quickPresets.length > 0 && (
        <div className="flex gap-1 pb-1">
          {quickPresets.map((preset) => (
            <button
              key={preset.label}
              className="flex-1 h-7 rounded-md border border-input bg-background text-xs font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                const { from, to } = preset.getDates();
                const fromStr = toISODateString(from);
                const toStr = toISODateString(to);
                setDraftFrom(from);
                setDraftTo(to);
                onChange({ from: fromStr, to: toStr });
                onClose?.();
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}
      <Calendar
        mode="range"
        selected={draftFrom ? { from: draftFrom, to: draftTo } : undefined}
        onSelect={handleSelect}
        numberOfMonths={1}
        fixedWeeks
        startMonth={new Date(new Date().getFullYear() - 10, 0)}
        endMonth={new Date(new Date().getFullYear() + 10, 11)}
      />
      {(draftFrom || draftTo) && (
        <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
          <span>
            {formatLabel(draftFrom)} – {formatLabel(draftTo)}
          </span>
          <button
            className="text-xs text-muted-foreground hover:text-foreground underline"
            onClick={handleClear}
          >
            Clear
          </button>
        </div>
      )}
      <button
        className={`w-full h-8 rounded-md text-xs font-medium transition-colors ${
          isDirty
            ? 'bg-primary text-primary-foreground hover:bg-primary/90'
            : 'bg-muted text-muted-foreground cursor-default'
        }`}
        onClick={(e) => {
          e.stopPropagation();
          handleApply();
        }}
        disabled={!isDirty}
      >
        Apply
      </button>
    </div>
  );
}

// =============================================================================
// TEXT CHIP INPUT PANEL
// =============================================================================

function TextChipInputPanel({
  value,
  onChange,
  onClose,
}: {
  value: string[];
  onChange: (chips: string[]) => void;
  onClose?: () => void;
}) {
  const [draft, setDraft] = React.useState('');

  const addChip = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || value.includes(trimmed)) {
      setDraft('');
      return;
    }
    const next = [...value, trimmed];
    onChange(next);
    setDraft('');
  };

  const removeChip = (chip: string) => {
    onChange(value.filter((c) => c !== chip));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.key === 'Enter' && draft.trim()) {
      e.preventDefault();
      addChip(draft);
    } else if (e.key === 'Backspace' && !draft && value.length > 0) {
      removeChip(value[value.length - 1]);
    }
  };

  return (
    <div className="p-3 space-y-2" onClick={(e) => e.stopPropagation()}>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {value.map((chip) => (
            <span
              key={chip}
              className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary text-xs px-2 py-0.5 font-medium"
            >
              {chip}
              <button
                type="button"
                className="hover:text-primary/70"
                onClick={(e) => {
                  e.stopPropagation();
                  removeChip(chip);
                }}
              >
                <XIcon className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <input
        type="text"
        className={INPUT_CLASS}
        placeholder="Type and press Enter..."
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        onClick={(e) => e.stopPropagation()}
        autoFocus
      />
      <p className="text-xs text-muted-foreground">
        Enter to add · Backspace to remove
      </p>
    </div>
  );
}

function TextSubMenuItem({
  item,
  currentChips,
  isActive,
  onChipsChange,
  onClearFilter,
}: {
  item: FilterOption;
  currentChips: string[];
  isActive: boolean;
  onChipsChange: (filterId: string, chips: string[]) => void;
  onClearFilter?: (filterId: string) => void;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <DropdownMenuSub open={open} onOpenChange={setOpen}>
      <DropdownMenuSubTrigger
        className={isActive ? 'bg-accent/60 font-medium' : ''}
      >
        {item.icon && (
          <span className="mr-2 flex size-4 items-center justify-center">
            {item.icon}
          </span>
        )}
        <span>{item.label}</span>
        {isActive && (
          <>
            <span className="ml-2 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
              {currentChips.length}
            </span>
            <span
              role="button"
              className="ml-1 flex size-5 items-center justify-center rounded hover:bg-muted text-muted-foreground hover:text-foreground"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onClearFilter?.(item.id);
              }}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <XIcon className="size-3" />
            </span>
          </>
        )}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent
        className="p-0 min-w-[200px]"
        sideOffset={2}
        alignOffset={-5}
      >
        <TextChipInputPanel
          value={currentChips}
          onChange={(chips) => onChipsChange(item.id, chips)}
          onClose={() => setOpen(false)}
        />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

function RangeSubMenuItem({
  item,
  currentRange,
  isActive,
  onRangeChange,
  onClearFilter,
}: {
  item: FilterOption;
  currentRange: NumberRangeFilter | DateRangeFilter;
  isActive: boolean;
  onRangeChange: (
    filterId: string,
    range: NumberRangeFilter | DateRangeFilter,
  ) => void;
  onClearFilter?: (filterId: string) => void;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <DropdownMenuSub open={open} onOpenChange={setOpen}>
      <DropdownMenuSubTrigger
        className={isActive ? 'bg-accent/60 font-medium' : ''}
      >
        {item.icon && (
          <span className="mr-2 flex size-4 items-center justify-center">
            {item.icon}
          </span>
        )}
        <span>{item.label}</span>
        {isActive && (
          <>
            <span className="ml-2 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
              ✓
            </span>
            <span
              role="button"
              className="ml-1 flex size-5 items-center justify-center rounded hover:bg-muted text-muted-foreground hover:text-foreground"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onClearFilter?.(item.id);
              }}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <XIcon className="size-3" />
            </span>
          </>
        )}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent
        className={`p-0 ${item.type === 'date' ? 'min-w-[280px]' : 'min-w-[200px]'}`}
        sideOffset={2}
        alignOffset={-5}
      >
        {item.type === 'number' ? (
          <NumberRangeInputPanel
            value={currentRange as NumberRangeFilter}
            onChange={(range) => onRangeChange(item.id, range)}
            onClose={() => setOpen(false)}
          />
        ) : (
          <DateRangeInputPanel
            value={currentRange as DateRangeFilter}
            onChange={(range) => onRangeChange(item.id, range)}
            onClose={() => setOpen(false)}
            quickPresets={item.quickPresets}
          />
        )}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

/** Returns true if this item or any of its descendants has an active filter. */
function isFilterActive(
  item: FilterOption,
  selectedValues: FilterValues,
): boolean {
  const v = selectedValues[item.id];
  if (Array.isArray(v) && v.length > 0) return true;
  if (
    v &&
    !Array.isArray(v) &&
    Object.values(v as object).some((val) => val !== undefined && val !== '')
  )
    return true;
  if (item.options) {
    return item.options.some((child) => isFilterActive(child, selectedValues));
  }
  return false;
}

function hasAnyActiveFilters(selectedValues: FilterValues): boolean {
  return Object.values(selectedValues).some((entry) => {
    if (Array.isArray(entry)) return entry.length > 0;
    if (entry && typeof entry === 'object') {
      return Object.values(entry).some(
        (val) => val !== undefined && val !== '' && val !== null,
      );
    }
    return false;
  });
}

/** Collects the item and all its descendants into a flat array. */
function collectDescendants(item: FilterOption): FilterOption[] {
  const result: FilterOption[] = [item];
  if (item.options) {
    for (const child of item.options) {
      result.push(...collectDescendants(child));
    }
  }
  return result;
}

// =============================================================================
// RECURSIVE FILTER MENU
// =============================================================================

function RecursiveFilterMenu({
  parentId,
  items,
  level = 0,
  selectedValues,
  onToggle,
  onRangeChange,
  onChipsChange,
  onItemClick,
  onClearFilter,
}: {
  parentId?: string;
  items: FilterOption[];
  level?: number;
  selectedValues: FilterValues;
  onToggle: (parentId: string, childId: string) => void;
  onRangeChange: (
    filterId: string,
    range: NumberRangeFilter | DateRangeFilter,
  ) => void;
  onChipsChange: (filterId: string, chips: string[]) => void;
  onItemClick: (item: FilterOption) => void;
  onClearFilter?: (filterId: string) => void;
}) {
  const [search, setSearch] = React.useState('');

  const filteredItems = React.useMemo(() => {
    if (!search) return items;
    return items.filter((item) =>
      item.label.toLowerCase().includes(search.toLowerCase()),
    );
  }, [items, search]);

  return (
    <>
      <div className="flex h-10 items-center gap-2 border-b px-3">
        <SearchIcon className="size-4 shrink-0 opacity-50" />
        <input
          className="flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
          placeholder={level === 0 ? 'Add Filter...' : 'Filter...'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.stopPropagation()}
          autoFocus={level > 0}
        />
      </div>
      <div className="max-h-[600px] overflow-y-auto p-1">
        {filteredItems.length === 0 && (
          <div className="py-6 text-center text-sm text-muted-foreground">
            No results found.
          </div>
        )}
        {filteredItems.map((item) => {
          // ── Text chip filter ───────────────────────────────────────────────
          if (item.type === 'text') {
            const rawValue = selectedValues[item.id];
            const currentChips = Array.isArray(rawValue)
              ? (rawValue as string[])
              : [];
            const isActive = currentChips.length > 0;

            return (
              <TextSubMenuItem
                key={item.id}
                item={item}
                currentChips={currentChips}
                isActive={isActive}
                onChipsChange={onChipsChange}
                onClearFilter={onClearFilter}
              />
            );
          }

          // ── Range filter (number or date) ──────────────────────────────────
          if (item.type === 'number' || item.type === 'date') {
            const rawValue = selectedValues[item.id];
            const currentRange =
              rawValue && !Array.isArray(rawValue) ? rawValue : {};
            const isActive = Object.values(currentRange).some(
              (v) => v !== undefined && v !== '',
            );

            return (
              <RangeSubMenuItem
                key={item.id}
                item={item}
                currentRange={currentRange}
                isActive={isActive}
                onRangeChange={onRangeChange}
                onClearFilter={onClearFilter}
              />
            );
          }

          // ── Discrete options (sub-menu with checkboxes) ────────────────────
          if (item.options && item.options.length > 0) {
            const activeCount = (() => {
              const v = selectedValues[item.id];
              return Array.isArray(v) ? v.length : 0;
            })();
            // Also consider children that hold their own range/select filters
            const isActive =
              activeCount > 0 || isFilterActive(item, selectedValues);
            return (
              <DropdownMenuSub key={item.id}>
                <DropdownMenuSubTrigger
                  className={isActive ? 'bg-accent/60 font-medium' : ''}
                >
                  {item.icon && (
                    <span className="mr-2 flex size-4 items-center justify-center">
                      {item.icon}
                    </span>
                  )}
                  <span>{item.label}</span>
                  {isActive && (
                    <>
                      {activeCount > 0 && (
                        <span className="ml-2 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                          {activeCount}
                        </span>
                      )}
                      <span
                        role="button"
                        className="ml-1 flex size-5 items-center justify-center rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onClearFilter?.(item.id);
                        }}
                        onPointerDown={(e) => e.stopPropagation()}
                      >
                        <XIcon className="size-3" />
                      </span>
                    </>
                  )}
                  {!isActive && item.count !== undefined && (
                    <span className="ml-auto text-xs text-muted-foreground">
                      {item.count}
                    </span>
                  )}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent
                  className="p-0 min-w-[200px]"
                  sideOffset={2}
                  alignOffset={-5}
                >
                  <RecursiveFilterMenu
                    parentId={item.id}
                    items={item.options}
                    level={level + 1}
                    selectedValues={selectedValues}
                    onToggle={onToggle}
                    onRangeChange={onRangeChange}
                    onChipsChange={onChipsChange}
                    onItemClick={onItemClick}
                    onClearFilter={onClearFilter}
                  />
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            );
          }

          // ── Checkbox item (inside a discrete sub-menu) ─────────────────────
          if (parentId) {
            const parentSelected = selectedValues[parentId];
            const isChecked =
              Array.isArray(parentSelected) && parentSelected.includes(item.id);
            return (
              <DropdownMenuCheckboxItem
                key={item.id}
                checked={isChecked}
                className={isChecked ? 'bg-accent/60 font-medium' : ''}
                onSelect={(e) => {
                  e.preventDefault();
                  onToggle(parentId, item.id);
                  item.onClick?.();
                }}
              >
                {item.icon && (
                  <span className="mr-2 flex size-4 items-center justify-center">
                    {item.icon}
                  </span>
                )}
                <span>{item.label}</span>
                {item.count !== undefined && (
                  <span
                    className={`ml-auto text-xs ${isChecked ? 'text-foreground/70' : 'text-muted-foreground'}`}
                  >
                    {item.count}
                  </span>
                )}
              </DropdownMenuCheckboxItem>
            );
          }

          // ── Plain item (top-level, no sub-items) ───────────────────────────
          return (
            <DropdownMenuItem
              key={item.id}
              onSelect={() => {
                onItemClick(item);
                item.onClick?.();
              }}
            >
              {item.icon && (
                <span className="mr-2 flex size-4 items-center justify-center">
                  {item.icon}
                </span>
              )}
              <span>{item.label}</span>
              {item.count !== undefined && (
                <span className="ml-auto text-xs text-muted-foreground">
                  {item.count}
                </span>
              )}
            </DropdownMenuItem>
          );
        })}
      </div>
    </>
  );
}
