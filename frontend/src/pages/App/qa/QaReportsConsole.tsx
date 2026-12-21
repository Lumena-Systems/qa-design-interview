import { BarChart3 } from 'lucide-react';
import { useState } from 'react';

import { Button, Input, Tabs, TabsList, TabsTrigger } from '@lumena/ui';
import { AUDIT_RAIL_LABELS } from '@shared/qa-chart-audit';
import type { EodDigest, MonthlyBranchRow, MonthlyRollupRow, RepeatFindingRow } from '@shared/qa-reports';
import { toast } from 'sonner';

import { useEodDigest, useMonthlyRollup, useRepeatFindings } from '@/api';
import { Breadcrumbs } from '@/components/ehr/Breadcrumbs';
import { FindingSeverityBadge } from '@/components/qa/FindingSeverityBadge';
import { PageHeader } from '@/components/ehr/PageHeader';
import type { ReportTab } from '@/types/qa-reports-console';
import { useNavigationBreadcrumbs } from '@/hooks/useNavigationBreadcrumbs';
import { useRegisterBreadcrumb } from '@/hooks/useRegisterBreadcrumb';
import { formatEodEmail, formatEodLedeParts } from '@/utils/eodEmail';
import { dateFromIso } from '@/utils/smartDate';
import { WorklistConsoleBody } from '../clinical/shared/WorklistConsoleBody';
import { WorklistTable, type WorklistColumn } from '../clinical/shared/WorklistTable';

const REPORT_TABS: Array<{ value: ReportTab; label: string }> = [
  { value: 'digest', label: 'End of day' },
  { value: 'monthly', label: 'Monthly rollup' },
  { value: 'repeat', label: 'Trends' },
];

const EYEBROW_CLASSES = 'text-[11px] font-medium tracking-wide uppercase';

function Stat({
  label,
  value,
  alert = false,
  sub,
}: {
  label: string;
  value: number | string;
  alert?: boolean;
  sub?: string;
}) {
  return (
    <div className="rounded-lg border px-4 py-3">
      <div className={`text-2xl font-semibold ${alert ? 'text-red-600' : ''}`}>{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
      {sub ? <div className={`mt-0.5 text-[11px] ${alert ? 'text-red-600' : 'text-muted-foreground/80'}`}>{sub}</div> : null}
    </div>
  );
}

// Numeric columns right-align (className drives cell AND header alignment via
// WorklistTable) so magnitudes compare straight down the column.
const monthlyColumns: WorklistColumn<MonthlyRollupRow>[] = [
  { key: 'check', label: 'Check', render: (row) => <span className="font-medium">{row.label}</span> },
  { key: 'rail', label: 'Rail', render: (row) => <span className="text-sm">{AUDIT_RAIL_LABELS[row.rail]}</span> },
  { key: 'severity', label: 'Severity', render: (row) => <FindingSeverityBadge severity={row.severity} /> },
  {
    key: 'open',
    label: 'Open',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{row.openFails}</span>,
  },
  {
    key: 'mitigated',
    label: 'Corrected',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{row.mitigatedFails}</span>,
  },
];

const branchColumns: WorklistColumn<MonthlyBranchRow>[] = [
  { key: 'branch', label: 'Branch', render: (row) => <span className="font-medium">{row.branch}</span> },
  {
    key: 'open',
    label: 'Open findings',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{row.openFails}</span>,
  },
  {
    key: 'mitigated',
    label: 'Corrected',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{row.mitigatedFails}</span>,
  },
  {
    key: 'high',
    label: 'High',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{row.highFails}</span>,
  },
];

const repeatColumns: WorklistColumn<RepeatFindingRow>[] = [
  { key: 'check', label: 'Check', render: (row) => <span className="font-medium">{row.label}</span> },
  { key: 'severity', label: 'Severity', render: (row) => <FindingSeverityBadge severity={row.severity} /> },
  {
    key: 'fails',
    label: 'Audits failed',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{row.totalFails}</span>,
  },
  {
    key: 'charts',
    label: 'Charts affected',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{row.chartsAffected}</span>,
  },
  {
    key: 'repeats',
    label: 'Repeat charts',
    className: 'text-right',
    render: (row) => <span className="tabular-nums">{row.repeatCharts}</span>,
  },
  {
    key: 'rate',
    label: 'Repeat rate',
    className: 'text-right',
    render: (row) => (
      <span className={`tabular-nums ${row.repeatRate >= 0.5 ? 'font-semibold text-red-600' : ''}`}>
        {Math.round(row.repeatRate * 100)}%
      </span>
    ),
  },
];

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

/** Formats the digest day as a written dateline, e.g. "Thursday, June 11, 2026". */
function digestDateLabel(digest: EodDigest): string {
  return (
    dateFromIso(digest.date)?.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }) ?? digest.date
  );
}

/**
 * The end-of-day briefing register — a written lede with the numbers inside
 * sentences plus report-line lists. Replaces the EOD email the QA Coordinator
 * hand-writes to the CCO; "Copy as email" puts the same content on the
 * clipboard as plain text.
 */
function EodBriefing({ digest, loading }: { digest: EodDigest; loading: boolean }) {
  const dateLabel = digestDateLabel(digest);
  const ledeParts = formatEodLedeParts(digest);

  return (
    <div className="space-y-8 pt-2">
      <div className="space-y-3">
        <p className={`${EYEBROW_CLASSES} text-muted-foreground`}>{dateLabel}</p>
        {/* The alarm sentence (late count) reads in red only when something
            is actually late. */}
        <p className="max-w-2xl text-xl font-normal leading-relaxed">
          {digest.clocks.overdue > 0 ? (
            <span className="font-semibold text-red-700">{ledeParts.alarm}</span>
          ) : (
            ledeParts.alarm
          )}{' '}
          {ledeParts.rest}
        </p>
      </div>
      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className={`${EYEBROW_CLASSES} mb-2 text-red-700`}>At risk</h2>
          {digest.atRisk.length === 0 ? (
            <p className="py-2 text-sm text-muted-foreground">
              Nothing late — all deadlines on track.
            </p>
          ) : (
            <ul>
              {digest.atRisk.map((row, index) => (
                <li
                  key={`${row.requirement}-${row.patientLast ?? 'agency'}-${index}`}
                  className="flex items-baseline justify-between gap-4 border-b py-2 last:border-b-0"
                >
                  <span className="text-sm">
                    <span className="font-semibold">{row.patientLast ?? 'Agency'}</span>
                    {' — '}
                    {row.requirement}
                  </span>
                  <span className="font-mono text-sm tabular-nums text-red-700">
                    −{Math.abs(row.daysLeft)}d
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="pt-2 text-sm text-muted-foreground">
            {digest.audits.blockedCharts} blocked charts · {digest.audits.openHighFindings} open high
            findings
          </p>
        </section>
        <section>
          <h2 className={`${EYEBROW_CLASSES} mb-2 text-primary`}>Today's activity</h2>
          <ul className="space-y-2 text-sm">
            <li>
              {digest.activity.signOffsToday} audits signed off{' '}
              <span className="text-muted-foreground">
                ({digest.activity.signOffsYesterday} yesterday)
              </span>
            </li>
            <li>
              {digest.activity.mitigationsToday} findings mitigated{' '}
              <span className="text-muted-foreground">
                ({digest.activity.mitigationsYesterday} yesterday)
              </span>
            </li>
            {digest.escalationsToday > 0 ? (
              <li>
                {digest.escalationsToday}{' '}
                {digest.escalationsToday === 1 ? 'escalation' : 'escalations'} logged
              </li>
            ) : null}
          </ul>
        </section>
      </div>
      <div className="flex items-center justify-between gap-4 border-t pt-3">
        <p className="text-xs text-muted-foreground">
          Replaces the hand-written EOD email — QA Coordinator → CCO
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={loading}
          onClick={() => {
            navigator.clipboard
              .writeText(formatEodEmail(digest, dateLabel))
              .then(() => toast.success('Briefing copied — paste it into your email to the CCO.'))
              .catch(() => toast.error("Couldn't copy — clipboard unavailable in this browser."));
          }}
        >
          Copy as email
        </Button>
      </div>
    </div>
  );
}

export function QaReportsConsole() {
  useRegisterBreadcrumb('QA Reports');
  const breadcrumbs = useNavigationBreadcrumbs('QA Reports');
  const [tab, setTab] = useState<ReportTab>('digest');
  const [month, setMonth] = useState(currentMonth());
  const { data: digest, isLoading: digestLoading, isError: digestError } = useEodDigest();
  const { data: monthly, isLoading: monthlyLoading, isError: monthlyError } = useMonthlyRollup(month);
  const { data: repeat, isLoading: repeatLoading, isError: repeatError } = useRepeatFindings();

  const isLoading =
    (tab === 'digest' && digestLoading) ||
    (tab === 'monthly' && monthlyLoading) ||
    (tab === 'repeat' && repeatLoading);

  const isError =
    (tab === 'digest' && digestError) ||
    (tab === 'monthly' && monthlyError) ||
    (tab === 'repeat' && repeatError);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        icon={BarChart3}
        title="QA Reports"
        subtitle="End-of-day briefing, monthly population summary, finding trends — the reports the QA Coordinator hand-writes today."
        leading={<Breadcrumbs crumbs={breadcrumbs} hideCurrentLabel />}
      />

      {/* Slim toolbar row — tabs left, month picker right when on monthly tab. */}
      <div className="flex items-center justify-between gap-4 border-b px-6 py-2">
        <Tabs value={tab} onValueChange={(value: string) => setTab(value as ReportTab)}>
          <TabsList>
            {REPORT_TABS.map((entry) => (
              <TabsTrigger key={entry.value} value={entry.value}>
                {entry.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {tab === 'monthly' ? (
          <Input
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            className="w-44"
          />
        ) : null}
      </div>

      <WorklistConsoleBody
        isLoading={isLoading}
        errorMessage={isError ? "Couldn't load this report — its numbers are unavailable. Retry shortly." : null}
      >
        {tab === 'digest' && digest ? (
          <EodBriefing digest={digest} loading={digestLoading} />
        ) : null}
        {tab === 'monthly' && monthly ? (
          <div className="space-y-6">
            <div className="grid max-w-md grid-cols-2 gap-3">
              <Stat label="Audits opened" value={monthly.auditsOpened} />
              <Stat label="Audits signed off" value={monthly.auditsSignedOff} />
            </div>
            <section>
              <h2 className="mb-2 text-sm font-medium text-muted-foreground">
                Findings by check ({monthly.findings.length})
              </h2>
              <WorklistTable
                columns={monthlyColumns}
                rows={monthly.findings}
                getId={(row) => row.checkId}
                emptyMessage="No findings for this month"
              />
            </section>
            <section>
              <h2 className="mb-2 text-sm font-medium text-muted-foreground">By branch</h2>
              <WorklistTable
                columns={branchColumns}
                rows={monthly.byBranch}
                getId={(row) => row.branch}
                emptyMessage="No branch activity"
              />
            </section>
          </div>
        ) : null}
        {tab === 'repeat' && repeat ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Repeat = same check failing on two or more audits of the same chart, across{' '}
              {repeat.auditsAnalyzed} audits. The QAPI improvement signal — per-clinician attribution
              is a fast-follow.
            </p>
            <WorklistTable
              columns={repeatColumns}
              rows={repeat.rows}
              getId={(row) => row.checkId}
              emptyMessage="No findings recorded yet"
            />
          </div>
        ) : null}
      </WorklistConsoleBody>
    </div>
  );
}
