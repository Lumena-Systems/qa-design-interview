import { useMemo, useState } from 'react';

import { ListChecks } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

import { cn } from '@lumena/ui';

import { fetchCalibration, useCheckCatalog } from '@/api';
import { PageHeader } from '@/components/ehr/PageHeader';
import { useRegisterBreadcrumb } from '@/hooks/useRegisterBreadcrumb';

import { CalibrationEvaluation } from '../calibration/CalibrationEvaluation';
import { RuleEvaluation } from './RuleEvaluation';
import { ActivityLog } from './ActivityLog';
import { CheckOverrideForm } from './CheckOverrideForm';
import { rubricByCheckMap } from './check-catalog-format';

const DEMO_ORG_ID = 'org-1'; // Client-side React Query cache-key discriminator only; the server derives the acting org from the session (single-tenant today).

type DetailTab = 'configuration' | 'evaluation';

/**
 * The fullscreen detail for one check, reached by clicking a check on the
 * Hospice Clinical Audit Agent page. Configuration holds the enforcement override form
 * (full-width) plus the activity log; Evaluation shows saved calibration or a manual rule test.
 */
export default function CheckDetailPage() {
  const { checkId = '' } = useParams();
  const { data: rows, isLoading } = useCheckCatalog(DEMO_ORG_ID);
  const row = rows?.find((r) => r.id === checkId) ?? null;
  useRegisterBreadcrumb(row?.label ?? 'Check');

  // The calibration list feeds the override form's recommendation/promote and
  // backs the Evaluation tab; reading it here also warms the shared cache key.
  const { data: calData } = useQuery({
    queryKey: ['qa', 'calibration', DEMO_ORG_ID],
    queryFn: () => fetchCalibration(),
  });
  const rubric = useMemo(
    () => rubricByCheckMap(calData?.rubrics).get(checkId) ?? null,
    [calData, checkId],
  );

  const isJudge = row?.runnerType === 'llm_rubric';
  const [tab, setTab] = useState<DetailTab>('configuration');
  const showEvaluation = tab === 'evaluation';

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        icon={ListChecks}
        leading={
          <Link to="/app/qa/check-catalog" className="text-sm text-muted-foreground hover:text-foreground">
            ← Checks
          </Link>
        }
        title={row?.label ?? checkId}
        subtitle={`${row?.instrumentItem ? `${row.instrumentItem} · ` : ''}${checkId}`}
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto w-full max-w-[1100px]">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading check…</p>
          ) : !row ? (
            <p className="text-sm text-muted-foreground">Check not found.</p>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex gap-1 border-b border-border/60">
                {(
                  [
                    ['configuration', 'Configuration'],
                    ['evaluation', 'Evaluation'],
                  ] as const
                ).map(([key, label]) => {
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTab(key)}
                      className={cn(
                        '-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors',
                        tab === key
                          ? 'border-accent text-foreground'
                          : 'border-transparent text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {showEvaluation ? (
                isJudge && rubric ? (
                  <CalibrationEvaluation key={checkId} checkId={checkId} />
                ) : (
                  <RuleEvaluation key={checkId} row={row} />
                )
              ) : (
                <div className="flex flex-col gap-8">
                  <CheckOverrideForm orgId={DEMO_ORG_ID} row={row} rubric={rubric} />
                  <ActivityLog checkId={checkId} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
