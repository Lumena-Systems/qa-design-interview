import { Gauge } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { Button } from '@lumena/ui';
import type { FilterOption, FilterValues } from '@lumena/ui';

import { CONSEQUENCE_LANE_VALUES, URGENCY_BAND_VALUES } from '@shared/qa';
import type { UrgencyBand } from '@shared/qa';
import {
  COMPLIANCE_ROW_TYPE_LABELS,
  COMPLIANCE_ROW_TYPE_VALUES,
  OWNER_ROLE_LABELS,
} from '@shared/qa-compliance';
import type { ComplianceRow } from '@shared/qa-compliance';

import { useComplianceRows } from '@/api';
import { Breadcrumbs } from '@/components/ehr/Breadcrumbs';
import { CitationPopover } from '@/components/qa/CitationPopover';
import { ConsequenceTag, CONSEQUENCE_LANE_LABELS } from '@/components/qa/ConsequenceTag';
import { EscalateDeadlineDialog } from '@/components/qa/EscalateDeadlineDialog';
import { PageHeader } from '@/components/ehr/PageHeader';
import { WorklistPatientCell } from '@/components/ehr/WorklistPatientCell';
import { WORKLIST_CONSOLE_SCOPES } from '@/constants/worklist-console-scopes';
import { clinicalFilterIcon } from '@/constants/clinical-filter-icons';
import { useNavigationBreadcrumbs } from '@/hooks/useNavigationBreadcrumbs';
import { useRegisterBreadcrumb } from '@/hooks/useRegisterBreadcrumb';
import { useWorklistConsoleState } from '@/hooks/useWorklistConsoleState';
import { buildWorklistSearchHaystack, matchesWorklistSearch } from '@/utils/worklist-search';
import { WorklistConsoleBody } from '../clinical/shared/WorklistConsoleBody';
import { WorklistTable, type WorklistColumn } from '../clinical/shared/WorklistTable';
import { WorklistFiltersBar } from '../clinical/shared/WorklistFiltersBar';

const COMPLIANCE_FILTER_KEYS = {
  band: 'band',
  lane: 'lane',
  type: 'type',
  branch: 'branch',
  owner: 'owner',
} as const;

/** Facet labels for the urgency bands — "Late" reads faster than "Overdue" in a filter list. */
const URGENCY_BAND_FILTER_LABELS: Record<UrgencyBand, string> = {
  overdue: 'Late',
  due_2_days: 'Due ≤2 days',
  due_7_days: 'Due ≤7 days',
  upcoming: 'Upcoming',
  waiting: 'Waiting',
};

function pickStringArray(value: FilterValues[string] | undefined): string[] {
  return Array.isArray(value) ? value : [];
}

/** Mono urgency readout: late is the alarm, today is bold, future days are quiet. */
function renderUrgency(daysLeft: number | null): ReactNode {
  if (daysLeft === null) return <span className="text-muted-foreground">—</span>;
  if (daysLeft < 0) {
    return <span className="font-semibold text-red-700">−{Math.abs(daysLeft)}d</span>;
  }
  if (daysLeft === 0) return <span className="font-medium">today</span>;
  return <span className="text-muted-foreground">{daysLeft}d</span>;
}

export function ComplianceConsole() {
  useRegisterBreadcrumb('Compliance');
  const breadcrumbs = useNavigationBreadcrumbs('Compliance');
  const { search, setSearch, filterValues, setFilterValues, reset } = useWorklistConsoleState(
    WORKLIST_CONSOLE_SCOPES.qaCompliance,
  );
  const [escalateRow, setEscalateRow] = useState<ComplianceRow | null>(null);

  const { data: rows = [], isLoading, isError } = useComplianceRows();

  const bandFilter = pickStringArray(filterValues[COMPLIANCE_FILTER_KEYS.band]);
  const laneFilter = pickStringArray(filterValues[COMPLIANCE_FILTER_KEYS.lane]);
  const typeFilter = pickStringArray(filterValues[COMPLIANCE_FILTER_KEYS.type]);
  const branchFilter = pickStringArray(filterValues[COMPLIANCE_FILTER_KEYS.branch]);
  const ownerFilter = pickStringArray(filterValues[COMPLIANCE_FILTER_KEYS.owner]);

  const branchOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of rows) if (row.branch) set.add(row.branch);
    return Array.from(set).sort();
  }, [rows]);

  const ownerOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of rows) set.add(row.owner.name);
    return Array.from(set).sort();
  }, [rows]);

  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        if (bandFilter.length > 0 && !bandFilter.includes(row.band)) return false;
        if (laneFilter.length > 0 && !laneFilter.includes(row.lane)) return false;
        if (typeFilter.length > 0 && !typeFilter.includes(row.type)) return false;
        if (branchFilter.length > 0 && (!row.branch || !branchFilter.includes(row.branch))) {
          return false;
        }
        if (ownerFilter.length > 0 && !ownerFilter.includes(row.owner.name)) return false;
        return matchesWorklistSearch(
          buildWorklistSearchHaystack({
            patientName: row.patientName ?? undefined,
            mrn: row.patientMrn ?? undefined,
            extra: [row.requirement, row.detail, row.branch],
          }),
          search,
        );
      }),
    [rows, bandFilter, laneFilter, typeFilter, branchFilter, ownerFilter, search],
  );

  const filterOptions = useMemo<FilterOption[]>(
    () => [
      {
        id: COMPLIANCE_FILTER_KEYS.band,
        label: 'Urgency',
        icon: clinicalFilterIcon.age,
        options: URGENCY_BAND_VALUES.map((band) => ({
          id: band,
          label: URGENCY_BAND_FILTER_LABELS[band],
        })),
      },
      {
        id: COMPLIANCE_FILTER_KEYS.lane,
        label: 'Consequence',
        icon: clinicalFilterIcon.complianceWindow,
        options: CONSEQUENCE_LANE_VALUES.map((lane) => ({
          id: lane,
          label: CONSEQUENCE_LANE_LABELS[lane],
        })),
      },
      {
        id: COMPLIANCE_FILTER_KEYS.type,
        label: 'Type',
        icon: clinicalFilterIcon.type,
        options: COMPLIANCE_ROW_TYPE_VALUES.map((type) => ({
          id: type,
          label: COMPLIANCE_ROW_TYPE_LABELS[type],
        })),
      },
      {
        id: COMPLIANCE_FILTER_KEYS.branch,
        label: 'Branch',
        icon: clinicalFilterIcon.branch,
        options: branchOptions.map((branch) => ({ id: branch, label: branch })),
      },
      {
        id: COMPLIANCE_FILTER_KEYS.owner,
        label: 'Owner',
        icon: clinicalFilterIcon.assignee,
        options: ownerOptions.map((owner) => ({ id: owner, label: owner })),
      },
    ],
    [branchOptions, ownerOptions],
  );

  const activeFilterCount = Object.values(filterValues).filter(
    (value) => Array.isArray(value) && value.length > 0,
  ).length;
  const filterLabel =
    activeFilterCount === 0
      ? 'Filter'
      : activeFilterCount === 1
        ? '1 filter'
        : `${activeFilterCount} filters`;

  const columns: WorklistColumn<ComplianceRow>[] = [
    {
      key: 'patient',
      label: 'Patient',
      sortable: true,
      getSortValue: (row) => row.patientName ?? '',
      render: (row) => (
        <WorklistPatientCell
          patientName={row.patientName ?? 'Agency-level'}
          referralId={row.referralId ?? ''}
          mrn={row.patientMrn ?? undefined}
        />
      ),
    },
    {
      key: 'requirement',
      label: 'Requirement',
      sortable: true,
      getSortValue: (row) => row.requirement,
      // Citation rides inside the requirement cell — it's reference material,
      // not a scan target, so it must never push the urgency column off-screen.
      render: (row) => (
        <div className="flex flex-col">
          <span className="flex items-center gap-1.5">
            {row.requirement}
            <CitationPopover citationId={row.citationId} />
          </span>
          <span className="text-xs text-muted-foreground">{row.detail}</span>
        </div>
      ),
    },
    // Urgency is the console's ranking rationale — the default sort and the
    // one column that must stay inside the viewport.
    {
      key: 'urgency',
      label: 'Urgency',
      sortable: true,
      className: 'font-mono text-xs tabular-nums',
      getSortValue: (row) => row.daysLeft ?? Number.MAX_SAFE_INTEGER,
      render: (row) => renderUrgency(row.daysLeft),
    },
    {
      key: 'consequence',
      label: 'Consequence',
      render: (row) => <ConsequenceTag lane={row.lane} />,
    },
    {
      key: 'owner',
      label: 'Owner',
      sortable: true,
      getSortValue: (row) => row.owner.name,
      render: (row) => (
        <div className="flex flex-col">
          <span className="text-xs">
            {row.owner.name}
            {row.owner.role === 'escalated' ? (
              <span className="ml-1 font-medium text-primary">↑</span>
            ) : row.owner.role === 'qa_coordinator' ? null : (
              // The coordinator fallback's name IS its role — a suffix would
              // render "QA Coordinator · QA coordinator".
              <span className="text-muted-foreground"> · {OWNER_ROLE_LABELS[row.owner.role]}</span>
            )}
          </span>
          {row.owner.escalation ? (
            <span className="text-[10px] text-muted-foreground">
              from {row.owner.escalation.fromName} · {row.owner.escalation.at}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'due',
      label: 'Due',
      sortable: true,
      className: 'tabular-nums text-xs',
      getSortValue: (row) => row.dueDate ?? '9999-12-31',
      render: (row) => <span className="text-muted-foreground">{row.dueDate ?? '—'}</span>,
    },
    {
      key: 'actions',
      label: '',
      className: 'text-right',
      render: (row) => (
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-[11px]"
          onClick={(e) => {
            e.stopPropagation();
            setEscalateRow(row);
          }}
        >
          Escalate
        </Button>
      ),
    },
  ];

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        icon={Gauge}
        title="Compliance"
        subtitle="Regulatory deadlines across the census — ranked by due date, attributed to the person responsible."
        leading={<Breadcrumbs crumbs={breadcrumbs} hideCurrentLabel />}
      />

      <WorklistFiltersBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search patient, MRN, requirement…"
        filterTitle={filterLabel}
        filterOptions={filterOptions}
        filterValues={filterValues}
        onFilterValuesChange={setFilterValues}
        countLabel={`${filtered.length} of ${rows.length} deadlines`}
        onReset={reset}
      />

      <WorklistConsoleBody
        isLoading={isLoading}
        errorMessage={
          // "The agency is clear" must never render on a failed fetch.
          isError
            ? "Couldn't load compliance deadlines — open deadlines may exist that aren't shown. Retry shortly."
            : null
        }
      >
        <WorklistTable
          fillHeight
          columns={columns}
          rows={filtered}
          getId={(row) => row.id}
          flatPageSize={50}
          defaultSort={{ key: 'urgency', dir: 'asc' }}
          getRowClassName={(row) =>
            row.daysLeft !== null && row.daysLeft < 0 ? 'border-l-2 border-l-red-600' : undefined
          }
          emptyMessage="Nothing open — the agency is clear."
          emptyDescription="Deadlines appear here as soon as a deadline starts running — NOE filings, HOPE windows, ADR responses, and the rest of the census-wide requirements."
        />
      </WorklistConsoleBody>

      <EscalateDeadlineDialog row={escalateRow} onClose={() => setEscalateRow(null)} />
    </div>
  );
}
