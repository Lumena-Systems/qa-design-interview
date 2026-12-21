import { CircleDollarSign, Flag, Gauge, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { Card, CardAction, CardContent, CardHeader, CardTitle, Skeleton } from '@lumena/ui';

import { useQaDashboard } from '@/api';
import { PageHeader } from '@/components/ehr/PageHeader';
import { StatTileCard } from '@/components/ehr/StatTileCard';
import { WorklistPatientCell } from '@/components/ehr/WorklistPatientCell';
import { ConsequenceTagPopover, CONSEQUENCE_LANE_LABELS } from '@/components/qa/ConsequenceTag';
import { DeadlineOwnerMenu } from '@/components/qa/DeadlineOwnerMenu';
import { QaTaskAssigneeMenu } from '@/components/qa/QaTaskAssigneeMenu';
import type { LaneFilter, NeedsAttentionRowProps } from '@/types/qa-dashboard';
import { useRegisterBreadcrumb } from '@/hooks/useRegisterBreadcrumb';
import { useDrillInNavigate } from '@/hooks/useDrillInNavigate';
import { buildDrillInNavigateState } from '@/utils/navigation-breadcrumbs';

const usd = (n: number) => '$' + Math.round(n).toLocaleString('en-US');

export function QaDashboardPage() {
  useRegisterBreadcrumb('QA Dashboard');
  const location = useLocation();
  const drillInNavigate = useDrillInNavigate();
  const trailState = buildDrillInNavigateState(location.state, { label: 'QA Dashboard', to: '/app/qa' });
  const [laneFilter, setLaneFilter] = useState<LaneFilter>(null);

  const { data, isLoading, isError } = useQaDashboard();

  function toggleLane(lane: NonNullable<LaneFilter>) {
    setLaneFilter((prev) => (prev === lane ? null : lane));
  }

  const tiles = data?.tiles;
  const items = data?.items ?? [];
  const totalItems = data?.totalItems ?? 0;
  const totalDeadlines = data?.totalDeadlines ?? 0;

  // The server already caps `items`; the overflow count is the uncapped total.
  // Under a lane filter the long tail isn't knowable client-side, so the
  // "+N more" line only renders unfiltered.
  const visibleItems = laneFilter ? items.filter((item) => item.lane === laneFilter) : items;
  const moreCount = laneFilter ? 0 : totalItems - items.length;

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        icon={Gauge}
        title="QA Dashboard"
        subtitle="The agency's compliance exposure — what it costs, what's driving it, who owns each item."
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4">
          {isError ? (
            <div className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              Couldn&apos;t load the QA dashboard — exposure may exist that isn&apos;t shown. Retry
              shortly.
            </div>
          ) : isLoading ? (
            <>
              <div className="grid grid-cols-3 gap-3">
                <Skeleton className="h-[88px] w-full rounded-lg" />
                <Skeleton className="h-[88px] w-full rounded-lg" />
                <Skeleton className="h-[88px] w-full rounded-lg" />
              </div>
              <Skeleton className="h-64 w-full rounded-lg" />
            </>
          ) : tiles ? (
            <>
              {/* Tiles */}
              <div className="grid grid-cols-3 gap-3">
                <StatTileCard
                  tile={{
                    label: 'Payment at risk',
                    value: (
                      <span title="estimated">{usd(tiles.payment.atRiskUsd)}</span>
                    ),
                    delta:
                      tiles.payment.accruesPerDayUsd > 0
                        ? `Growing ${usd(tiles.payment.accruesPerDayUsd)}/day — NOE accrual, held claims, GIP`
                        : 'Nothing accruing today',
                    tone: tiles.payment.atRiskUsd > 0 ? 'red' : 'emerald',
                    icon: <CircleDollarSign className="size-4" />,
                    onClick: () => toggleLane('payment'),
                  }}
                />
                <StatTileCard
                  tile={{
                    label: 'HQRP timeliness',
                    value:
                      tiles.hqrp.score.score === null
                        ? '—'
                        : `${(tiles.hqrp.score.score * 100).toFixed(1)}%`,
                    delta: tiles.hqrp.score.belowCliff
                      ? `Below the 90% cliff — next ${tiles.hqrp.timelySubmissionsToCliff} must land timely`
                      : `${tiles.hqrp.score.lateRecordsToCliff} submissions of headroom above the cliff`,
                    tone: tiles.hqrp.score.belowCliff ? 'red' : 'emerald',
                    icon: <Gauge className="size-4" />,
                    to: '/app/qa/reconciliation',
                    state: trailState,
                  }}
                />
                <StatTileCard
                  tile={{
                    label: 'Out of compliance on survey',
                    value: String(tiles.survey.count),
                    delta:
                      tiles.survey.count > 0
                        ? `IDG ×${tiles.survey.overdueIdg} · high findings ×${tiles.survey.openHighFindings} · binder${tiles.survey.binderSnapshotDate ? ` ${tiles.survey.binderSnapshotDate}` : ''} inside`
                        : `Clear — binder${tiles.survey.binderSnapshotDate ? ` ${tiles.survey.binderSnapshotDate}` : ''} inside`,
                    tone: tiles.survey.count > 0 ? 'amber' : 'emerald',
                    icon: <Flag className="size-4" />,
                    to: '/app/qa/binder',
                    state: trailState,
                  }}
                />
              </div>

              {/* Needs attention */}
              <Card className="gap-3 py-4">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    <TriangleAlert className="size-4 text-muted-foreground" />
                    Needs attention
                    {laneFilter ? (
                      <span className="text-xs font-normal text-muted-foreground">
                        · {CONSEQUENCE_LANE_LABELS[laneFilter]} —{' '}
                        <button
                          type="button"
                          className="underline decoration-dotted underline-offset-2 hover:text-foreground"
                          onClick={() => setLaneFilter(null)}
                        >
                          clear filter
                        </button>
                      </span>
                    ) : (
                      <span className="text-xs font-normal text-muted-foreground">
                        · {totalItems} generating exposure now
                      </span>
                    )}
                  </CardTitle>
                  <CardAction>
                    <Link
                      to="/app/qa/compliance"
                      state={trailState}
                      className="rounded-sm text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      All {totalDeadlines} deadlines →
                    </Link>
                  </CardAction>
                </CardHeader>

                {visibleItems.length === 0 ? (
                  <CardContent className="pt-0">
                    <div className="flex min-h-[72px] items-center justify-center px-2 py-4 text-center text-sm text-muted-foreground">
                      Nothing needs attention — no late deadlines, stuck submissions, or unassigned
                      audits.
                    </div>
                  </CardContent>
                ) : (
                  <div className="pt-0">
                    {visibleItems.map((item) => (
                      <NeedsAttentionRow
                        key={item.id}
                        item={item}
                        onRowClick={
                          item.patientId
                            ? (patientId) => drillInNavigate(`/app/patients/${patientId}`)
                            : null
                        }
                      />
                    ))}
                    {moreCount > 0 && (
                      <div className="border-t border-border/50 px-6 py-2 text-xs text-muted-foreground">
                        +{moreCount} more
                      </div>
                    )}
                  </div>
                )}
              </Card>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function NeedsAttentionRow({ item, onRowClick }: NeedsAttentionRowProps) {
  const accruing = item.measure.accruesPerDayUsd !== null && item.measure.accruesPerDayUsd > 0;
  const interactive = onRowClick !== null;

  return (
    <div
      className={[
        'flex items-start gap-3 border-t border-border/50 px-6 py-2',
        interactive
          ? 'cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 hover:bg-muted/50'
          : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={interactive ? () => onRowClick(item.patientId!) : undefined}
      {...(interactive && {
        role: 'button',
        tabIndex: 0,
        onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onRowClick(item.patientId!);
          }
        },
      })}
    >
      {/* Patient cell */}
      <div className="w-44 shrink-0">
        <WorklistPatientCell
          patientName={item.patientName ?? 'Agency-level'}
          referralId={item.referralId ?? ''}
          mrn={item.patientMrn ?? undefined}
        />
      </div>

      {/* Description */}
      <div className="flex min-w-0 flex-1 items-center gap-1.5 text-sm text-muted-foreground">
        <span className="truncate" title={item.description}>{item.description}</span>
      </div>

      {/* Lane badge — consequence + statute live in its hover popover.
          Fixed width so the measure column starts at the same x on every row. */}
      <div className="w-32 shrink-0" onClick={(e) => e.stopPropagation()}>
        <ConsequenceTagPopover
          lane={item.lane}
          consequence={item.consequence}
          citationId={item.citationId}
        />
      </div>

      {/* Measure */}
      <div className="w-20 shrink-0 text-right font-mono text-xs tabular-nums">
        {item.measure.kind === 'usd' ? (
          <span
            className={accruing ? 'font-semibold text-red-700' : 'text-foreground'}
            title="estimated"
          >
            {usd(item.measure.value)}
            {accruing ? ' ↗' : ''}
          </span>
        ) : item.measure.kind === 'days_late' ? (
          <span className="font-semibold text-red-700">−{Math.abs(item.measure.value)}d</span>
        ) : (
          <span className="text-muted-foreground">{item.measure.value}d open</span>
        )}
      </div>

      {/* Owner cell — same inline assignee pattern as the QA Center worklist. */}
      <div className="w-36 shrink-0 text-xs" onClick={(e) => e.stopPropagation()}>
        {item.kind === 'audit' && item.auditId ? (
          <QaTaskAssigneeMenu
            taskId={`qa-chart-audit-${item.auditId}`}
            assignedTo={item.assignedTo ?? undefined}
          />
        ) : item.owner && item.deadline ? (
          <div className="flex flex-col items-start">
            <DeadlineOwnerMenu row={item.deadline} owner={item.owner} />
            {item.owner.escalation ? (
              <span className="px-1.5 text-[10px] text-muted-foreground">
                from {item.owner.escalation.fromName} · {item.owner.escalation.at}
              </span>
            ) : null}
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </div>

    </div>
  );
}
