import {
  ChevronsDownUp,
  ChevronsUpDown,
  ClipboardCheck,
  HeartHandshake,
  NotebookPen,
  Route,
  ScrollText,
  SearchCheck,
  XCircle,
} from 'lucide-react';
import { useMemo, useState, type ComponentType, type ReactNode } from 'react';

import { Badge, Button, cn } from '@lumena/ui';
import type { DateRangeFilter, FilterOption, FilterValues } from '@lumena/ui';

import {
  QA_CENTER_DEFAULT_WINDOW_DAYS,
  QA_DOCUMENT_TYPE_LABEL,
  QA_DOCUMENT_TYPE_VALUES,
  QA_TASK_STATUS_VALUES,
} from '@shared/qa-center';

import { useQaCenterTasks, useStaff } from '@/api';
import { CoconutTreesIcon } from '@/components/CoconutTreesIcon';
import { QaTaskAssigneeMenu } from '@/components/qa/QaTaskAssigneeMenu';
import { WORKLIST_CONSOLE_SCOPES } from '@/constants/worklist-console-scopes';
import { useWorklistConsoleState } from '@/hooks/useWorklistConsoleState';
import { clinicalFilterIcon } from '@/constants/clinical-filter-icons';
import { filterOptionIcon } from '@/constants/clinical-filter-option-icons';
import { PageHeader } from '@/components/ehr/PageHeader';
import { StatusFilterChip, StatusFilterChipRow } from '@/components/ehr/StatusFilterChip';
import { WorklistMrnCell } from '@/components/ehr/WorklistMrnCell';
import { WorklistPatientCell } from '@/components/ehr/WorklistPatientCell';
import type { QaCenterTask, QaDocumentType, QaTaskStatus } from '@/types';
import { useDrillInNavigate } from '@/hooks/useDrillInNavigate';
import { useRegisterBreadcrumb } from '@/hooks/useRegisterBreadcrumb';
import { buildWorklistSearchHaystack, matchesWorklistSearch } from '@/utils/worklist-search';
import {
  QA_STATUS_LABEL,
  QaStatusGlyph,
  QaStatusIndicator,
  qaStatusFilterIcon,
} from './QaStatusIndicator';
import type {
  WorklistColumn,
  WorklistGroupCollapse,
  WorklistGroupDef,
} from '../shared/WorklistTable';
import { WorklistTable } from '../shared/WorklistTable';
import { WorklistConsoleBody } from '../shared/WorklistConsoleBody';
import { WorklistFiltersBar } from '../shared/WorklistFiltersBar';
import { WorklistGroupBySelect } from '../shared/WorklistGroupBySelect';

const QA_FILTER_KEYS = {
  status: 'status',
  type: 'type',
  eventDate: 'eventDate',
} as const;

/** Document-type icons — same glyphs the siderail uses (OASIS = coconut trees, HOPE = heart-handshake). */
const QA_TYPE_ICON: Record<QaDocumentType, ComponentType<{ className?: string }>> = {
  order: ScrollText,
  'visit-note': NotebookPen,
  oasis: CoconutTreesIcon,
  hope: HeartHandshake,
  'plan-of-care': Route,
  'chart-audit': SearchCheck,
};

const QA_TYPE_FILTER_ICON: Record<QaDocumentType, ReactNode> = {
  order: filterOptionIcon(ScrollText),
  'visit-note': filterOptionIcon(NotebookPen),
  oasis: <CoconutTreesIcon className="size-3.5" />,
  hope: filterOptionIcon(HeartHandshake),
  'plan-of-care': filterOptionIcon(Route),
  'chart-audit': filterOptionIcon(SearchCheck),
};

/** Soft per-status tint for an active status chip; color identity matches the row glyphs.
 * Inline hex because the curated theme palette has no amber/emerald/orange scales. */
const QA_STATUS_CHIP_ACTIVE: Record<QaTaskStatus, string> = {
  pending: 'border-[#fde68a] bg-[#fffbeb] text-[#92400e]',
  approved: 'border-[#a7f3d0] bg-[#ecfdf5] text-[#065f46]',
  returned: 'border-[#fed7aa] bg-[#fff7ed] text-[#9a3412]',
};

const EVENT_DATE_QUICK_PRESETS = [
  {
    label: `Last ${QA_CENTER_DEFAULT_WINDOW_DAYS} days`,
    getDates: () => {
      const to = new Date();
      const from = new Date();
      from.setDate(from.getDate() - QA_CENTER_DEFAULT_WINDOW_DAYS);
      return { from, to };
    },
  },
  {
    label: 'Last 30 days',
    getDates: () => {
      const to = new Date();
      const from = new Date();
      from.setDate(from.getDate() - 30);
      return { from, to };
    },
  },
  {
    label: 'This year',
    getDates: () => {
      const to = new Date();
      const from = new Date(to.getFullYear(), 0, 1);
      return { from, to };
    },
  },
];

function pickStringArray<T extends string>(value: FilterValues[string] | undefined): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function pickDateRange(value: FilterValues[string] | undefined): DateRangeFilter | undefined {
  if (!value || Array.isArray(value)) return undefined;
  if ('from' in value || 'to' in value) return value as DateRangeFilter;
  return undefined;
}

function countActiveQaFilters(values: FilterValues): number {
  let n = 0;
  for (const v of Object.values(values)) {
    if (Array.isArray(v)) {
      if (v.length > 0) n += 1;
    } else if (v && Object.values(v).some((x) => x !== undefined && x !== '')) {
      n += 1;
    }
  }
  return n;
}

function oldestAgeDays(rows: QaCenterTask[]): number {
  return rows.reduce((max, row) => Math.max(max, row.ageDays), 0);
}

/** "oldest Nd" header signal; red past the same 7-day threshold as the Days Waiting badge. */
function renderQaGroupAge(rows: QaCenterTask[]): ReactNode {
  const oldest = oldestAgeDays(rows);
  return (
    <span className={cn('tabular-nums', oldest > 7 && 'font-medium text-red-700')}>
      oldest {oldest}d
    </span>
  );
}

/** Group-header summary: per-status counts plus the oldest wait, so a collapsed
 * group can be triaged without expanding it. */
function renderQaGroupSummary(rows: QaCenterTask[]): ReactNode {
  const totals: Record<QaTaskStatus, number> = { pending: 0, approved: 0, returned: 0 };
  for (const row of rows) totals[row.status] += 1;
  return (
    <span className="flex items-center gap-3 text-[11px] font-normal text-muted-foreground">
      {QA_TASK_STATUS_VALUES.filter((s) => totals[s] > 0).map((s) => (
        <span key={s} className="flex items-center gap-1 tabular-nums">
          <QaStatusGlyph status={s} />
          {totals[s]} {QA_STATUS_LABEL[s]}
        </span>
      ))}
      {renderQaGroupAge(rows)}
    </span>
  );
}

/** Age-only variant for the status grouping, where a status breakdown would repeat the header. */
function renderQaGroupAgeSummary(rows: QaCenterTask[]): ReactNode {
  return (
    <span className="flex items-center text-[11px] font-normal text-muted-foreground">
      {renderQaGroupAge(rows)}
    </span>
  );
}

/**
 * Buckets carry the raw value (not the display label) so "View all" can apply the
 * bucket directly as a filter; `renderLabel` maps it back for the section header.
 */
const QA_GROUP_DEFS: WorklistGroupDef<QaCenterTask>[] = [
  {
    key: 'documentType',
    label: 'Document type',
    getValue: (t) => t.documentType,
    renderLabel: (value) => QA_DOCUMENT_TYPE_LABEL[value as QaDocumentType],
    renderSummary: renderQaGroupSummary,
  },
  {
    key: 'status',
    label: 'Status',
    getValue: (t) => t.status,
    renderLabel: (value) => QA_STATUS_LABEL[value as QaTaskStatus],
    renderSummary: renderQaGroupAgeSummary,
  },
  {
    key: 'eventDate',
    label: 'Event date',
    getValue: (t) => t.eventDate.slice(0, 10),
    renderLabel: (value) =>
      new Date(`${value}T00:00:00`).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    renderSummary: renderQaGroupSummary,
  },
  {
    key: 'patient',
    label: 'Patient',
    getValue: (t) => t.patientName,
    // One group per patient — headers alone (with summaries) are the overview.
    defaultCollapsed: true,
    renderSummary: renderQaGroupSummary,
  },
];

/** Initial expand/collapse posture for a grouping dimension. */
function defaultGroupCollapse(groupByKey: string | null): WorklistGroupCollapse {
  const def = QA_GROUP_DEFS.find((g) => g.key === groupByKey);
  return { base: def?.defaultCollapsed ? 'collapsed' : 'expanded', exceptions: new Set() };
}

export function QaCenterConsole() {
  useRegisterBreadcrumb('QA Center', '/app/clinical/qa');
  const drillInNavigate = useDrillInNavigate();

  const {
    search,
    setSearch,
    filterValues,
    setFilterValues,
    groupByKey,
    setGroupByKey,
    reset,
  } = useWorklistConsoleState(WORKLIST_CONSOLE_SCOPES.qaCenter);

  const { data: tasks = [], isLoading, isError } = useQaCenterTasks();
  const { data: staff = [] } = useStaff({ active: true });

  // Staff.id → display name, for the assignee column's sort and search text.
  const staffNameById = useMemo(
    () => new Map(staff.map((member) => [member.id, member.displayName])),
    [staff],
  );

  // Ephemeral view state; lives here (not in the console slice) so the toolbar's
  // collapse/expand-all button and the table share one source of truth.
  const [groupCollapse, setGroupCollapse] = useState<WorklistGroupCollapse>(() =>
    defaultGroupCollapse(groupByKey),
  );

  const statusFilter = pickStringArray<QaTaskStatus>(filterValues[QA_FILTER_KEYS.status]);
  const typeFilter = pickStringArray<QaDocumentType>(filterValues[QA_FILTER_KEYS.type]);
  const dateRange = pickDateRange(filterValues[QA_FILTER_KEYS.eventDate]);

  function handleGroupByChange(key: string | null) {
    setGroupByKey(key);
    setGroupCollapse(defaultGroupCollapse(key));
  }

  /** "View all N" on a capped group — apply the bucket as a filter/search and flatten. */
  function handleViewAllGroup(groupKey: string, value: string) {
    if (groupKey === 'documentType') {
      setFilterValues({ ...filterValues, [QA_FILTER_KEYS.type]: [value] });
    } else if (groupKey === 'status') {
      setFilterValues({ ...filterValues, [QA_FILTER_KEYS.status]: [value] });
    } else if (groupKey === 'eventDate') {
      setFilterValues({ ...filterValues, [QA_FILTER_KEYS.eventDate]: { from: value, to: value } });
    } else if (groupKey === 'patient') {
      setSearch(value);
    }
    handleGroupByChange(null);
  }

  function toggleFilterChip(key: string, id: string) {
    const current = pickStringArray<string>(filterValues[key]);
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    const updated = { ...filterValues };
    if (next.length === 0) {
      delete updated[key];
    } else {
      updated[key] = next;
    }
    setFilterValues(updated);
  }

  const filtered = useMemo(() => {
    const visible = tasks.filter((task) => {
      if (statusFilter.length > 0 && !statusFilter.includes(task.status)) return false;
      if (typeFilter.length > 0 && !typeFilter.includes(task.documentType)) return false;
      const eventDay = task.eventDate.slice(0, 10);
      if (dateRange?.from && eventDay < dateRange.from) return false;
      if (dateRange?.to && eventDay > dateRange.to) return false;
      if (
        !matchesWorklistSearch(
          buildWorklistSearchHaystack({
            patientName: task.patientName,
            mrn: task.mrn,
            clinicianName: task.clinicianName,
            taskLabel: task.taskLabel,
            extra: [task.assignedTo && staffNameById.get(task.assignedTo)],
          }),
          search,
        )
      ) {
        return false;
      }
      return true;
    });
    // Reviewed work sinks below the queue that still needs attention.
    return visible.sort(
      (a, b) => Number(a.status === 'approved') - Number(b.status === 'approved'),
    );
  }, [tasks, statusFilter, typeFilter, dateRange, search, staffNameById]);

  const summary = useMemo(() => {
    const totals = { pending: 0, approved: 0, returned: 0 };
    const byType = new Map<QaDocumentType, number>();
    for (const t of QA_DOCUMENT_TYPE_VALUES) byType.set(t, 0);
    for (const task of tasks) {
      totals[task.status] += 1;
      byType.set(task.documentType, (byType.get(task.documentType) ?? 0) + 1);
    }
    return { totals, byType };
  }, [tasks]);

  const filterOptions = useMemo<FilterOption[]>(
    () => [
      {
        id: QA_FILTER_KEYS.status,
        label: 'Status',
        icon: clinicalFilterIcon.status,
        options: QA_TASK_STATUS_VALUES.map((s) => ({
          id: s,
          label: QA_STATUS_LABEL[s],
          icon: qaStatusFilterIcon(s),
        })),
      },
      {
        id: QA_FILTER_KEYS.type,
        label: 'Document type',
        icon: clinicalFilterIcon.type,
        options: QA_DOCUMENT_TYPE_VALUES.map((t) => ({
          id: t,
          label: QA_DOCUMENT_TYPE_LABEL[t],
          icon: QA_TYPE_FILTER_ICON[t],
        })),
      },
      {
        id: QA_FILTER_KEYS.eventDate,
        label: 'Event date',
        type: 'date',
        icon: clinicalFilterIcon.date,
        quickPresets: EVENT_DATE_QUICK_PRESETS,
      },
    ],
    [],
  );

  const activeFilterCount = countActiveQaFilters(filterValues);
  const filterLabel =
    activeFilterCount === 0
      ? 'Filter'
      : activeFilterCount === 1
        ? '1 filter'
        : `${activeFilterCount} filters`;

  const columns: WorklistColumn<QaCenterTask>[] = [
    {
      key: 'patient',
      label: 'Patient',
      sortable: true,
      getSortValue: (t) => t.patientName,
      render: (t) => (
        <WorklistPatientCell
          patientName={t.patientName}
          referralId={t.referralId}
          mrn={t.mrn}
        />
      ),
    },
    {
      key: 'mrn',
      label: 'MRN',
      className: 'font-mono text-xs',
      sortable: true,
      getSortValue: (t) => t.mrn ?? '',
      render: (t) => <WorklistMrnCell mrn={t.mrn} />,
    },
    {
      key: 'task',
      label: 'Task',
      sortable: true,
      className: 'max-w-[280px]',
      getSortValue: (t) => t.taskLabel,
      render: (t) => {
        const Icon = QA_TYPE_ICON[t.documentType];
        return (
          <span
            className="flex items-center gap-1.5 text-xs text-muted-foreground"
            title={t.taskLabel}
          >
            <Icon className="size-3.5 shrink-0" />
            <span className="min-w-0 truncate">{t.taskLabel}</span>
          </span>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      getSortValue: (t) => QA_STATUS_LABEL[t.status],
      render: (t) => <QaStatusIndicator status={t.status} />,
    },
    {
      key: 'assignee',
      label: 'Assignee',
      sortable: true,
      getSortValue: (t) => staffNameById.get(t.assignedTo ?? '') ?? '',
      render: (t) => (
        // Interactive cell inside a clickable row — keep the menu from drilling in.
        <div onClick={(e) => e.stopPropagation()}>
          <QaTaskAssigneeMenu taskId={t.id} assignedTo={t.assignedTo} />
        </div>
      ),
    },
    {
      key: 'eventDate',
      label: 'Event Date',
      sortable: true,
      className: 'tabular-nums text-xs',
      getSortValue: (t) => t.eventDate,
      render: (t) => (
        <span className="text-muted-foreground">
          {new Date(t.eventDate).toLocaleDateString('en-US', {
            month: '2-digit',
            day: '2-digit',
            year: '2-digit',
          })}
        </span>
      ),
    },
    {
      key: 'age',
      label: 'Days Waiting',
      sortable: true,
      className: 'text-right text-xs',
      getSortValue: (t) => t.ageDays,
      render: (t) => (
        <Badge
          variant="outline"
          className={cn(
            'text-[10px] font-normal tabular-nums',
            t.ageDays > 7
              ? 'border-transparent bg-red-100 text-red-700'
              : 'border-transparent text-muted-foreground',
          )}
        >
          {t.ageDays}d
        </Badge>
      ),
    },
  ];

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24">
        <XCircle className="size-8 text-destructive" />
        <p className="text-sm text-muted-foreground">Failed to load the QA queue.</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        icon={ClipboardCheck}
        title="QA Center"
        subtitle="Cross-document review queue — approve completed documentation or return it to the clinician with a reason. Approved orders move to the Order Console's To Be Sent bucket; chart audit tasks open the audit workspace."
      />

      <WorklistFiltersBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search patient, clinician, assignee, task…"
        filterTitle={filterLabel}
        filterOptions={filterOptions}
        filterValues={filterValues}
        onFilterValuesChange={setFilterValues}
        hideClearAll
        trailing={
          <>
            <WorklistGroupBySelect
              groups={QA_GROUP_DEFS}
              value={groupByKey}
              onChange={handleGroupByChange}
            />
            {groupByKey !== null && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 gap-1 px-2 text-xs text-muted-foreground"
                onClick={() =>
                  setGroupCollapse({
                    base: groupCollapse.base === 'collapsed' ? 'expanded' : 'collapsed',
                    exceptions: new Set(),
                  })
                }
              >
                {groupCollapse.base === 'collapsed' ? (
                  <>
                    <ChevronsUpDown className="size-3.5" />
                    Expand all
                  </>
                ) : (
                  <>
                    <ChevronsDownUp className="size-3.5" />
                    Collapse all
                  </>
                )}
              </Button>
            )}
          </>
        }
        onReset={() => {
          reset();
          setGroupCollapse(defaultGroupCollapse(null));
        }}
        disableReset={false}
      />

      {/* Summary chips double as filter toggles for status and document type. */}
      <StatusFilterChipRow className="px-4" aria-label="QA status and document type filter">
        {QA_TASK_STATUS_VALUES.map((s) => (
          <StatusFilterChip
            key={s}
            active={statusFilter.includes(s)}
            label={QA_STATUS_LABEL[s]}
            count={summary.totals[s]}
            glyph={<QaStatusGlyph status={s} />}
            activeCn={QA_STATUS_CHIP_ACTIVE[s]}
            onClick={() => toggleFilterChip(QA_FILTER_KEYS.status, s)}
          />
        ))}
        <span className="mx-2 h-4 w-px bg-border" />
        {QA_DOCUMENT_TYPE_VALUES.map((t) => {
          const Icon = QA_TYPE_ICON[t];
          return (
            <StatusFilterChip
              key={t}
              active={typeFilter.includes(t)}
              label={QA_DOCUMENT_TYPE_LABEL[t]}
              count={summary.byType.get(t)}
              glyph={<Icon className="size-3.5 shrink-0" />}
              onClick={() => toggleFilterChip(QA_FILTER_KEYS.type, t)}
            />
          );
        })}
      </StatusFilterChipRow>

      <WorklistConsoleBody isLoading={isLoading}>
        <WorklistTable
          fillHeight
          columns={columns}
          rows={filtered}
          getId={(t) => t.id}
          groups={QA_GROUP_DEFS}
          groupByKey={groupByKey}
          flatPageSize={50}
          groupCollapse={groupCollapse}
          onGroupCollapseChange={setGroupCollapse}
          onViewAllGroup={handleViewAllGroup}
          onRowClick={(t) => {
            drillInNavigate(`/app/${t.actionPath}`);
          }}
          emptyMessage="Nothing in the QA queue for this filter."
          emptyDescription="Completed visit notes, orders, OASIS, and Plans of Care queue here for review; returned documents stay listed until the clinician corrects and resubmits."
        />
      </WorklistConsoleBody>

    </div>
  );
}
