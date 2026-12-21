import { RefreshCw } from 'lucide-react';
import { useMemo } from 'react';

import { Button } from '@lumena/ui';
import type { FilterOption, FilterValues } from '@lumena/ui';
import { HOPE_TIMEPOINT_CONSOLE_LABELS } from '@shared/hope-assessment';
import { HOPE_TIMEPOINT_VALUES, URGENCY_BAND_VALUES } from '@shared/qa';
import type { UrgencyBand } from '@shared/qa';
import type { HopeReconRow } from '@shared/qa-hope-recon';

import { useAcceptHopeAssessment, useHopeReconciliation } from '@/api';
import { Breadcrumbs } from '@/components/ehr/Breadcrumbs';
import { UrgencyPill } from '@/components/qa/UrgencyPill';
import { PageHeader } from '@/components/ehr/PageHeader';
import { WORKLIST_CONSOLE_SCOPES } from '@/constants/worklist-console-scopes';
import { clinicalFilterIcon } from '@/constants/clinical-filter-icons';
import { useNavigationBreadcrumbs } from '@/hooks/useNavigationBreadcrumbs';
import { useRegisterBreadcrumb } from '@/hooks/useRegisterBreadcrumb';
import { useWorklistConsoleState } from '@/hooks/useWorklistConsoleState';
import { buildWorklistSearchHaystack, matchesWorklistSearch } from '@/utils/worklist-search';
import { WorklistConsoleBody } from '../clinical/shared/WorklistConsoleBody';
import { WorklistTable, type WorklistColumn } from '../clinical/shared/WorklistTable';
import { WorklistFiltersBar } from '../clinical/shared/WorklistFiltersBar';

/** "Late" matches the vocabulary used in ComplianceConsole — 'Overdue' avoided per vocabulary rule. */
const URGENCY_BAND_FILTER_LABELS: Record<UrgencyBand, string> = {
  overdue: 'Late',
  due_2_days: 'Due ≤2 days',
  due_7_days: 'Due ≤7 days',
  upcoming: 'Upcoming',
  waiting: 'Waiting',
};

const RECON_FILTER_KEYS = {
  band: 'band',
  timepoint: 'timepoint',
  branch: 'branch',
} as const;

function pickStringArray(value: FilterValues[string] | undefined): string[] {
  return Array.isArray(value) ? value : [];
}

export function HopeReconciliationConsole() {
  useRegisterBreadcrumb('Reconciliation');
  const breadcrumbs = useNavigationBreadcrumbs('Reconciliation');
  const { search, setSearch, filterValues, setFilterValues, reset } = useWorklistConsoleState(
    WORKLIST_CONSOLE_SCOPES.qaRecon,
  );
  const { data, isLoading, isError } = useHopeReconciliation();
  const accept = useAcceptHopeAssessment();

  const rows = data?.worklist ?? [];

  const branchOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of rows) if (row.branch) set.add(row.branch);
    return Array.from(set).sort();
  }, [rows]);

  const bandFilter = pickStringArray(filterValues[RECON_FILTER_KEYS.band]);
  const timepointFilter = pickStringArray(filterValues[RECON_FILTER_KEYS.timepoint]);
  const branchFilter = pickStringArray(filterValues[RECON_FILTER_KEYS.branch]);

  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        if (bandFilter.length > 0 && !bandFilter.includes(row.band)) return false;
        if (timepointFilter.length > 0 && !timepointFilter.includes(row.timepoint)) return false;
        if (branchFilter.length > 0 && !branchFilter.includes(row.branch)) return false;
        return matchesWorklistSearch(
          buildWorklistSearchHaystack({
            patientName: row.patientName,
            mrn: row.patientMrn,
          }),
          search,
        );
      }),
    [rows, bandFilter, timepointFilter, branchFilter, search],
  );

  const filterOptions = useMemo<FilterOption[]>(
    () => [
      {
        id: RECON_FILTER_KEYS.band,
        label: 'Urgency',
        icon: clinicalFilterIcon.age,
        options: URGENCY_BAND_VALUES.map((band) => ({
          id: band,
          label: URGENCY_BAND_FILTER_LABELS[band],
        })),
      },
      {
        id: RECON_FILTER_KEYS.timepoint,
        label: 'Timepoint',
        icon: clinicalFilterIcon.type,
        options: HOPE_TIMEPOINT_VALUES.map((tp) => ({
          id: tp,
          label: HOPE_TIMEPOINT_CONSOLE_LABELS[tp],
        })),
      },
      {
        id: RECON_FILTER_KEYS.branch,
        label: 'Branch',
        icon: clinicalFilterIcon.branch,
        options: branchOptions.map((branch) => ({ id: branch, label: branch })),
      },
    ],
    [branchOptions],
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

  // Memoized — the action cell closes over the mutation, and WorklistTable's
  // sort memo keys on the columns reference.
  const columns = useMemo<WorklistColumn<HopeReconRow>[]>(
    () => [
      {
        key: 'patient',
        label: 'Patient',
        render: (row) => (
          <div className="flex flex-col">
            <span className="font-medium">{row.patientName}</span>
            <span className="text-xs text-muted-foreground">{row.patientMrn}</span>
          </div>
        ),
      },
      {
        key: 'timepoint',
        label: 'Timepoint',
        render: (row) => (
          <span className="text-sm">{HOPE_TIMEPOINT_CONSOLE_LABELS[row.timepoint]}</span>
        ),
      },
      {
        key: 'exported',
        label: 'Exported',
        render: (row) => <span className="text-sm">{row.exportedAt}</span>,
      },
      {
        key: 'deadline',
        label: 'Submission deadline',
        render: (row) => <span className="text-sm">{row.submissionDeadline}</span>,
      },
      {
        key: 'urgency',
        label: 'Urgency',
        render: (row) => <UrgencyPill band={row.band} daysLeft={row.daysLeft} />,
      },
      {
        key: 'action',
        label: '',
        render: (row) => (
          <Button
            size="sm"
            variant="outline"
            disabled={accept.isPending}
            onClick={() => accept.mutate({ id: row.id })}
          >
            Mark accepted (FVR)
          </Button>
        ),
      },
    ],
    [accept.isPending, accept.mutate],
  );

  const score = data?.score;
  const scorePercent =
    score?.score === null || score === undefined ? null : Math.round(score.score * 1000) / 10;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        icon={RefreshCw}
        title="Reconciliation"
        subtitle="iQIES vs EHR — confirm every exported HOPE record was accepted before its submission deadline."
        leading={<Breadcrumbs crumbs={breadcrumbs} hideCurrentLabel />}
      />

      <WorklistFiltersBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search patient, MRN…"
        filterTitle={filterLabel}
        filterOptions={filterOptions}
        filterValues={filterValues}
        onFilterValuesChange={setFilterValues}
        countLabel={`${filtered.length} of ${rows.length} records`}
        onReset={reset}
      />

      <WorklistConsoleBody
        isLoading={isLoading}
        errorMessage={
          // "Nothing awaiting acceptance — reconciled" must never render on a
          // failed fetch, and a hidden HQRP banner must not read as safe.
          isError
            ? "Couldn't load HOPE reconciliation — the worklist and HQRP score are unavailable. Retry shortly."
            : null
        }
      >
        <div className="space-y-6">
          {score ? (
            <div
              className={`rounded-lg border px-4 py-3 ${score.belowCliff ? 'border-red-300 bg-red-50' : ''}`}
            >
              <div className="flex items-baseline gap-3">
                <span
                  className={`text-3xl font-semibold ${score.belowCliff ? 'text-red-600' : ''}`}
                >
                  {scorePercent === null ? '—' : `${scorePercent}%`}
                </span>
                <span className="text-sm text-muted-foreground">
                  rolling HQRP timeliness · {score.timely} of {score.totalDue} timely ·{' '}
                  {score.windowStart} → {score.windowEnd}
                </span>
              </div>
              <p
                className={`mt-1 text-sm ${score.belowCliff ? 'text-red-600' : 'text-muted-foreground'}`}
              >
                {score.belowCliff
                  ? 'BELOW the 90% threshold — 4-point APU cut (42 CFR §418.312(j))'
                  : `${score.lateRecordsToCliff} more late record${score.lateRecordsToCliff === 1 ? '' : 's'} before the 4-point APU cliff`}
              </p>
            </div>
          ) : null}
          <section>
            <h2 className="mb-2 text-sm font-medium text-muted-foreground">
              Awaiting iQIES acceptance ({filtered.length})
            </h2>
            <WorklistTable
              columns={columns}
              rows={filtered}
              getId={(row) => row.id}
              emptyMessage="Nothing awaiting acceptance — reconciled"
            />
            {accept.isError ? (
              <p className="mt-2 text-xs text-destructive">
                Failed to record acceptance — please try again.
              </p>
            ) : null}
          </section>
          {data && data.reviewAndCorrect.length > 0 ? (
            <section>
              <h2 className="mb-2 text-sm font-medium text-muted-foreground">
                Open Review &amp; Correct windows
              </h2>
              <ul className="space-y-1">
                {data.reviewAndCorrect.map((window) => (
                  <li key={window.dataQuarter} className="rounded-lg border px-4 py-2 text-sm">
                    <span className="font-medium">{window.dataQuarter}</span> — corrections close{' '}
                    {window.closesOn}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </WorklistConsoleBody>
    </div>
  );
}
