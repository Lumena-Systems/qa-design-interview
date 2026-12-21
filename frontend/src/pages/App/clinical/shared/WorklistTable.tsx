import { ChevronDown, ChevronRight } from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';

import {
  Button,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  cn,
} from '@lumena/ui';

import { DataTableHeaderCell } from '@/components/table/DataTableHeaderCell';
import { useMeasuredColumnResize } from '@/hooks/useMeasuredColumnResize';
import type { DataTableHeaderAlign } from '@/types';

export type SortDirection = 'asc' | 'desc';

export interface WorklistColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  className?: string;
  /** Custom sort key when the value is not a top-level row property. */
  getSortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

/**
 * Describes one way to group the rows. Pass a list of these to enable grouping;
 * the active definition (selected via {@link WorklistGroupBySelect}) buckets rows
 * by `getValue` and renders a collapsible section header per bucket.
 *
 * Group order follows the rows' current sort: buckets appear in the order their
 * first row appears, so sorting the relevant column also orders the groups.
 */
export interface WorklistGroupDef<T> {
  /** Stable identifier used by the group-by selector. */
  key: string;
  /** Label shown in the group-by selector. */
  label: string;
  /** Bucket key for a row — rows sharing a value land in the same group. */
  getValue: (row: T) => string;
  /** Section header content; defaults to the raw bucket value. */
  renderLabel?: (value: string, rows: T[]) => React.ReactNode;
  /** Start every section collapsed — for high-cardinality groupings (e.g. one group per patient). */
  defaultCollapsed?: boolean;
  /** Right-aligned section-header summary computed from the bucket rows (e.g. status breakdown). */
  renderSummary?: (rows: T[]) => React.ReactNode;
}

/**
 * Expand/collapse posture for grouped sections: `base` is what every group does
 * until the user toggles it, `exceptions` holds the values toggled the other way.
 * "Collapse all" / "Expand all" is just a base flip with an empty exception set.
 */
export interface WorklistGroupCollapse {
  base: 'expanded' | 'collapsed';
  exceptions: ReadonlySet<string>;
}

export interface WorklistTableProps<T> {
  columns: WorklistColumn<T>[];
  rows: T[];
  getId: (row: T) => string;
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  emptyMessage?: string;
  emptyDescription?: string;
  bulkActionFooter?: (selectedIds: string[]) => React.ReactNode;
  highlightId?: string;
  onRowClick?: (row: T) => void;
  /** When true, table scrolls inside the row and sticky headers stay visible. */
  fillHeight?: boolean;
  defaultSort?: { key: string; dir: SortDirection };
  size?: 'sm' | 'md';
  /** Available groupings. Supply alongside `groupByKey` to render grouped sections. */
  groups?: WorklistGroupDef<T>[];
  /** Active grouping key, or `null`/`undefined` for a flat (ungrouped) table. */
  groupByKey?: string | null;
  /**
   * Max rows rendered per group before a "Showing N of M" footer takes over, so one
   * huge group cannot push the groups below it out of reach.
   */
  groupPageSize?: number;
  /**
   * Same cap for the flat (ungrouped) view — opt-in so existing consoles keep their
   * render-everything behavior. Caution when combining with selection: "Select all"
   * still selects every filtered row, including ones hidden behind the cap.
   */
  flatPageSize?: number;
  /**
   * "View all" escape hatch on capped groups — typically applies the bucket value as
   * a filter and clears grouping. When omitted the footer offers in-place "Show all".
   */
  onViewAllGroup?: (groupKey: string, value: string) => void;
  /** Controlled collapse state (enables a toolbar-level collapse/expand all). */
  groupCollapse?: WorklistGroupCollapse;
  onGroupCollapseChange?: (next: WorklistGroupCollapse) => void;
  /** Optional per-row className, e.g. for status-based left-border indicators. */
  getRowClassName?: (row: T) => string | undefined;
}

function resolveAlign(className?: string): DataTableHeaderAlign {
  if (!className) return 'left';
  if (className.includes('text-right')) return 'right';
  if (className.includes('text-center')) return 'center';
  return 'left';
}

const FOOTER_BUTTON_CLASS = 'h-6 px-2 text-[11px] font-normal';

interface ShowMoreFooterRowProps {
  colCount: number;
  shown: number;
  total: number;
  /** Rows revealed per "Show more" click. */
  step: number;
  /** Left padding that aligns the footer with the column's text (groups indent past the chevron). */
  indentClass: string;
  onShowMore: () => void;
  /** In-place full reveal; superseded by `onViewAll` when provided. */
  onShowAll: () => void;
  /** Escape hatch that leaves pagination (e.g. apply the group as a filter). */
  onViewAll?: (() => void) | undefined;
}

/** "Showing N of M · Show X more · Show/View all M" — shared by grouped sections and the flat view. */
function ShowMoreFooterRow({
  colCount,
  shown,
  total,
  step,
  indentClass,
  onShowMore,
  onShowAll,
  onViewAll,
}: ShowMoreFooterRowProps) {
  const hidden = total - shown;
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colCount} className="py-1">
        <div
          className={cn('flex items-center gap-2 text-[11px] text-muted-foreground', indentClass)}
        >
          <span className="tabular-nums">
            Showing {shown.toLocaleString('en-US')} of {total.toLocaleString('en-US')}
          </span>
          <Button variant="ghost" size="sm" className={FOOTER_BUTTON_CLASS} onClick={onShowMore}>
            Show {Math.min(step, hidden).toLocaleString('en-US')} more
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={FOOTER_BUTTON_CLASS}
            onClick={onViewAll ?? onShowAll}
          >
            {onViewAll ? 'View' : 'Show'} all {total.toLocaleString('en-US')}
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

export function WorklistTable<T>({
  columns,
  rows,
  getId,
  selectedIds,
  onSelectionChange,
  emptyMessage = 'No items',
  emptyDescription,
  bulkActionFooter,
  highlightId,
  onRowClick,
  fillHeight = false,
  defaultSort,
  size = 'md',
  groups,
  groupByKey,
  groupPageSize = 50,
  flatPageSize,
  onViewAllGroup,
  groupCollapse,
  onGroupCollapseChange,
  getRowClassName,
}: WorklistTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(defaultSort?.key ?? null);
  const [sortDir, setSortDir] = useState<SortDirection>(defaultSort?.dir ?? 'asc');
  const [internalCollapse, setInternalCollapse] = useState<WorklistGroupCollapse>({
    base: 'expanded',
    exceptions: new Set(),
  });
  const [groupRowLimits, setGroupRowLimits] = useState<Record<string, number>>({});
  const [flatRowLimit, setFlatRowLimit] = useState<number | undefined>(undefined);
  const highlightRef = useRef<HTMLTableRowElement | null>(null);

  const selectable = Boolean(selectedIds && onSelectionChange);
  const leadingCount = selectable ? 1 : 0;
  const colCount = leadingCount + columns.length;

  const { headerRowRef, widths, onResizeStart, measured, totalWidth } = useMeasuredColumnResize(
    colCount,
    rows.length > 0,
  );

  useEffect(() => {
    if (highlightId && highlightRef.current) {
      highlightRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [highlightId, rows]);

  const allSelected =
    selectable && rows.length > 0 && rows.every((r) => selectedIds!.includes(getId(r)));
  const someSelected = selectable && rows.some((r) => selectedIds!.includes(getId(r)));

  function toggleSort(key: string) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  const sorted = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    return [...rows].sort((a, b) => {
      const va = col?.getSortValue
        ? col.getSortValue(a)
        : String((a as Record<string, unknown>)[sortKey] ?? '');
      const vb = col?.getSortValue
        ? col.getSortValue(b)
        : String((b as Record<string, unknown>)[sortKey] ?? '');
      const cmp =
        typeof va === 'number' && typeof vb === 'number'
          ? va - vb
          : String(va).localeCompare(String(vb));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [rows, sortKey, sortDir, columns]);

  const activeGroup = useMemo(
    () => (groupByKey ? (groups?.find((g) => g.key === groupByKey) ?? null) : null),
    [groups, groupByKey],
  );

  /**
   * Bucket the already-sorted rows by the active grouping. A Map preserves
   * insertion order, so groups surface in the order their first row appears —
   * i.e. the current column sort drives group order too.
   */
  const groupedSections = useMemo(() => {
    if (!activeGroup) return null;
    const map = new Map<string, T[]>();
    for (const row of sorted) {
      const value = activeGroup.getValue(row);
      const bucket = map.get(value);
      if (bucket) bucket.push(row);
      else map.set(value, [row]);
    }
    return [...map.entries()].map(([value, groupRows]) => ({ value, rows: groupRows }));
  }, [sorted, activeGroup]);

  // Flat-view cap mirrors the per-group cap; inactive unless `flatPageSize` is set.
  const flatLimit = flatPageSize !== undefined ? (flatRowLimit ?? flatPageSize) : undefined;
  const flatVisibleRows =
    flatLimit !== undefined && sorted.length > flatLimit ? sorted.slice(0, flatLimit) : sorted;
  const flatHiddenCount = sorted.length - flatVisibleRows.length;

  // Controlled collapse state wins; the internal fallback keeps standalone tables working.
  const collapse = groupCollapse ?? internalCollapse;

  // Reset collapse posture and row limits whenever the grouping dimension changes.
  useEffect(() => {
    setInternalCollapse({
      base: activeGroup?.defaultCollapsed ? 'collapsed' : 'expanded',
      exceptions: new Set(),
    });
    setGroupRowLimits({});
    setFlatRowLimit(undefined);
  }, [activeGroup]);

  function isGroupCollapsed(value: string): boolean {
    return (collapse.base === 'collapsed') !== collapse.exceptions.has(value);
  }

  function toggleGroup(value: string) {
    const exceptions = new Set(collapse.exceptions);
    if (exceptions.has(value)) exceptions.delete(value);
    else exceptions.add(value);
    const next: WorklistGroupCollapse = { base: collapse.base, exceptions };
    if (onGroupCollapseChange) onGroupCollapseChange(next);
    else setInternalCollapse(next);
  }

  function handleSelectAll() {
    if (!onSelectionChange) return;
    if (allSelected) {
      onSelectionChange(selectedIds!.filter((id) => !rows.some((r) => getId(r) === id)));
    } else {
      onSelectionChange([...new Set([...selectedIds!, ...rows.map(getId)])]);
    }
  }

  function handleSelectRow(id: string) {
    if (!onSelectionChange) return;
    onSelectionChange(
      selectedIds!.includes(id) ? selectedIds!.filter((x) => x !== id) : [...selectedIds!, id],
    );
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-16 text-center">
        <p className="text-sm font-medium text-muted-foreground">{emptyMessage}</p>
        {emptyDescription && (
          <p className="max-w-sm text-xs text-muted-foreground/70">{emptyDescription}</p>
        )}
      </div>
    );
  }

  const textSizeClass = size === 'sm' ? 'text-xs' : 'text-sm';

  function renderDataRow(row: T) {
    const id = getId(row);
    const isSelected = selectedIds?.includes(id) ?? false;
    const isHighlighted = id === highlightId;
    return (
      <TableRow
        key={id}
        ref={isHighlighted ? highlightRef : undefined}
        className={cn(
          onRowClick &&
            'cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40',
          isSelected && 'bg-accent/10',
          isHighlighted && 'bg-primary/5 ring-2 ring-inset ring-primary/40',
          getRowClassName?.(row),
        )}
        onClick={onRowClick ? () => onRowClick(row) : undefined}
        {...(onRowClick && {
          role: 'button',
          tabIndex: 0,
          onKeyDown: (e: React.KeyboardEvent<HTMLTableRowElement>) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onRowClick(row);
            }
          },
        })}
      >
        {selectable && (
          <TableCell className="w-10" onClick={(e) => e.stopPropagation()}>
            <Checkbox
              checked={isSelected}
              onCheckedChange={() => handleSelectRow(id)}
              aria-label={`Select row ${id}`}
            />
          </TableCell>
        )}
        {columns.map((col) => (
          <TableCell key={col.key} className={col.className}>
            {col.render(row)}
          </TableCell>
        ))}
      </TableRow>
    );
  }

  return (
    <div className={cn('flex flex-col', fillHeight && 'min-h-0 flex-1')}>
      <Table
        containerClassName={fillHeight ? 'min-h-0 overflow-auto' : undefined}
        className={cn(
          textSizeClass,
          // Measured resize locks each col to its pixel width — override the
          // Table primitive's w-full or table-fixed redistributes slack into the
          // last column (shows up as empty space beside right-aligned cells).
          measured ? 'table-fixed !w-max' : 'w-full',
        )}
        style={measured && totalWidth ? { width: totalWidth } : undefined}
      >
        {measured && (
          <colgroup>
            {widths.map((w, i) => (
              <col key={i} style={{ width: w }} />
            ))}
          </colgroup>
        )}
        <TableHeader sticky>
          <TableRow ref={headerRowRef}>
            {selectable && (
              <TableHead className="w-10">
                <Checkbox
                  checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                  onCheckedChange={handleSelectAll}
                  aria-label="Select all"
                />
              </TableHead>
            )}
            {columns.map((col, i) => (
              <DataTableHeaderCell
                key={col.key}
                columnKey={col.key}
                label={col.label}
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={col.sortable ? toggleSort : undefined}
                onResizeStart={measured ? onResizeStart(leadingCount + i) : undefined}
                align={resolveAlign(col.className)}
                className={col.className}
              />
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {groupedSections
            ? groupedSections.map((section) => {
                const collapsed = isGroupCollapsed(section.value);
                const rowLimit = groupRowLimits[section.value] ?? groupPageSize;
                const visibleRows =
                  section.rows.length > rowLimit ? section.rows.slice(0, rowLimit) : section.rows;
                const hiddenCount = section.rows.length - visibleRows.length;
                return (
                  <Fragment key={section.value}>
                    <TableRow className="hover:bg-transparent">
                      {/* Opaque sticky cell pinned just below the column header row (h-11). */}
                      <TableCell
                        colSpan={colCount}
                        className="sticky top-11 z-10 bg-card p-0 shadow-[0_1px_0_0_var(--border)]"
                      >
                        <button
                          type="button"
                          onClick={() => toggleGroup(section.value)}
                          aria-expanded={!collapsed}
                          className="flex w-full items-center gap-1.5 px-4 py-2 text-left text-xs font-semibold text-foreground hover:bg-muted/50"
                        >
                          {collapsed ? (
                            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
                          )}
                          <span className="truncate">
                            {activeGroup?.renderLabel
                              ? activeGroup.renderLabel(section.value, section.rows)
                              : section.value}
                          </span>
                          <span className="ml-1 shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
                            {section.rows.length.toLocaleString('en-US')}
                          </span>
                          {activeGroup?.renderSummary && (
                            <span className="ml-auto flex shrink-0 items-center pl-4 font-normal">
                              {activeGroup.renderSummary(section.rows)}
                            </span>
                          )}
                        </button>
                      </TableCell>
                    </TableRow>
                    {!collapsed && visibleRows.map(renderDataRow)}
                    {!collapsed && hiddenCount > 0 && (
                      <ShowMoreFooterRow
                        colCount={colCount}
                        shown={visibleRows.length}
                        total={section.rows.length}
                        step={groupPageSize}
                        indentClass="pl-9"
                        onShowMore={() =>
                          setGroupRowLimits((prev) => ({
                            ...prev,
                            [section.value]: rowLimit + groupPageSize,
                          }))
                        }
                        onShowAll={() =>
                          setGroupRowLimits((prev) => ({
                            ...prev,
                            [section.value]: section.rows.length,
                          }))
                        }
                        onViewAll={
                          activeGroup && onViewAllGroup
                            ? () => onViewAllGroup(activeGroup.key, section.value)
                            : undefined
                        }
                      />
                    )}
                  </Fragment>
                );
              })
            : flatVisibleRows.map(renderDataRow)}
          {!groupedSections && flatPageSize !== undefined && flatHiddenCount > 0 && (
            <ShowMoreFooterRow
              colCount={colCount}
              shown={flatVisibleRows.length}
              total={sorted.length}
              step={flatPageSize}
              indentClass="pl-4"
              onShowMore={() =>
                setFlatRowLimit((prev) => (prev ?? flatPageSize) + flatPageSize)
              }
              onShowAll={() => setFlatRowLimit(sorted.length)}
            />
          )}
        </TableBody>
      </Table>

      {selectable && selectedIds!.length > 0 && bulkActionFooter && (
        <div className="mt-2 flex shrink-0 items-center gap-2 rounded-md border border-border bg-accent/10 px-4 py-2 text-sm">
          <span className="font-medium text-foreground">{selectedIds!.length} selected</span>
          {bulkActionFooter(selectedIds!)}
        </div>
      )}
    </div>
  );
}
