// Local React Query adapter. No requests leave the browser.
import { keepPreviousData, useQuery, useMutation, useQueryClient, type UseQueryResult, type UseMutationResult } from '@tanstack/react-query';
import { staticQaGet, staticQaPut, staticQaPost } from './mock/qa-static';
import type { Staff, QaCenterTask } from '@/types';
import type { BinderSnapshotListItem, SurveyBinder } from '@shared/qa-binder';
import type { ComplianceRow, ComplianceSummary } from '@shared/qa-compliance';
import type { HopeReconciliation } from '@shared/qa-hope-recon';
import type { EodDigest, MonthlyRollup, RepeatFindingAnalytics } from '@shared/qa-reports';
import type { QaDashboard } from '@shared/qa-dashboard';
import type { EffectiveCheckRow } from '@shared/qa-check-catalog';
import type { JudgeEvalRunDto, JudgeLabelDto, JudgeVerdict, ScoredLabelDetail } from '@shared/qa-judge-eval';
import type { AssignQaTaskInput, EscalateDeadlineInput } from '@/types/qa-ownership';

async function get<T>(path: string): Promise<T> {
  const data = staticQaGet(path);
  if (data === undefined) throw new Error('No saved demo data for this request.');
  return data as T;
}
async function post<T>(path: string, body = {}): Promise<T> {
  const data = staticQaPost(path, body);
  if (data === undefined) throw new Error('This action is unavailable in the demo.');
  return data as T;
}
async function put<T>(path: string, body = {}): Promise<T> {
  return staticQaPut(path, body) as T;
}
export function apiErrorData<T>(error: unknown): T | null {
  return error instanceof Error ? { message: error.message } as T : null;
}
const queryKeys = {
  qaCenter: () => ['app', 'qa-center'] as const,
  staff: (filters?: StaffFilters) => ['app', 'staff', filters ?? {}] as const,
  qaCompliance: () => ['app', 'qa', 'compliance'] as const,
  qaComplianceSummary: () => ['app', 'qa', 'compliance', 'summary'] as const,
  qaDashboard: () => ['app', 'qa', 'dashboard'] as const,
  qaAudit: (id: string) => ['app', 'qa', 'audits', 'detail', id] as const,
  qaAudits: (episodeId: string) => ['app', 'qa', 'audits', 'list', episodeId] as const,
  qaHopeRecon: () => ['app', 'qa', 'hope-reconciliation'] as const,
  qaDigest: () => ['app', 'qa', 'reports', 'digest'] as const,
  qaMonthly: (month: string) => ['app', 'qa', 'reports', 'monthly', month] as const,
  qaRepeatFindings: () => ['app', 'qa', 'reports', 'repeat-findings'] as const,
  qaBinder: () => ['app', 'qa', 'binder'] as const,
  qaBinderSnapshots: () => ['app', 'qa', 'binder', 'snapshots'] as const,
  qaBinderSnapshot: (id: string) => ['app', 'qa', 'binder', 'snapshots', id] as const,
  qaChecks: (orgId: string) => ['app', 'qa', 'checks', orgId] as const,
  qaCheckChangeLog: (checkId: string) => ['app', 'qa', 'checks', checkId, 'change-log'] as const,
  qaAuditDefs: (orgId: string) => ['app', 'qa', 'audit-definitions', orgId] as const,
};
export interface StaffFilters {
  active?: boolean;
  branch?: string;
  credentials?: string[];
  disciplines?: string[];
}

export function useQaCenterTasks(): UseQueryResult<QaCenterTask[], Error> {
  return useQuery({
    queryKey: queryKeys.qaCenter(),
    queryFn: () => get<QaCenterTask[]>('/api/app/qa-center'),
    refetchInterval: 30_000,
  });
}

export function useSubmitQaReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { taskId: string; status: 'approved' | 'returned'; reason?: string; changeRequests: string[]; resolvedFindingIds: string[] }) => post<{ ok: true }>('/api/app/qa-center/review', body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.qaCenter() }),
  });
}

export function useCreateQaAudit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (referralId: string) => post<QaCenterTask>('/api/app/qa-center/new-audit', { referralId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.qaCenter() }),
  });
}

export function useStaff(
  filters?: StaffFilters,
): UseQueryResult<Staff[], Error> {
  const qs = new URLSearchParams();
  if (filters?.branch) qs.set('branch', filters.branch);
  if (filters?.active !== undefined) qs.set('active', String(filters.active));
  for (const c of filters?.credentials ?? []) qs.append('credentials', c);
  for (const d of filters?.disciplines ?? []) qs.append('disciplines', d);
  const qstr = qs.toString() ? `?${qs.toString()}` : '';
  return useQuery({
    queryKey: queryKeys.staff(filters),
    queryFn: () => get<Staff[]>(`/api/app/staff${qstr}`),
    // Staff roster changes infrequently — keep warm for 5 min
    staleTime: 5 * 60_000,
  });
}

export function useComplianceRows(): UseQueryResult<ComplianceRow[]> {
  return useQuery({
    queryKey: queryKeys.qaCompliance(),
    queryFn: () => get<ComplianceRow[]>('/api/app/qa/compliance'),
  });
}

export function useComplianceSummary(): UseQueryResult<ComplianceSummary> {
  return useQuery({
    queryKey: queryKeys.qaComplianceSummary(),
    queryFn: () => get<ComplianceSummary>('/api/app/qa/compliance/summary'),
  });
}

export function useQaDashboard(): UseQueryResult<QaDashboard> {
  return useQuery({
    queryKey: queryKeys.qaDashboard(),
    queryFn: () => get<QaDashboard>('/api/app/qa/dashboard'),
  });
}

export function useEscalateDeadline(): UseMutationResult<{ ok: true }, Error, EscalateDeadlineInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body) => post<{ ok: true }>('/api/app/qa/compliance/escalate', body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.qaCompliance() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.qaComplianceSummary() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.qaDashboard() });
    },
  });
}

/**
 * Route a QA Center task to a reviewer (or clear it with assignedTo: null).
 * Chart-audit task ids write through to ChartAudit.assignedTo, so the audit
 * list cache invalidates too.
 */
export function useAssignQaTask(): UseMutationResult<{ ok: true }, Error, AssignQaTaskInput> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body) => post<{ ok: true }>('/api/app/qa-center/assign', body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.qaCenter() });
      void queryClient.invalidateQueries({ queryKey: ['app', 'qa', 'audits'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.qaDashboard() });
    },
  });
}
export function useHopeReconciliation(): UseQueryResult<HopeReconciliation> {
  return useQuery({
    queryKey: queryKeys.qaHopeRecon(),
    queryFn: () => get<HopeReconciliation>('/api/app/qa/hope-reconciliation'),
  });
}

export function useAcceptHopeAssessment(): UseMutationResult<
  { id: string; status: string; acceptedAt: string },
  Error,
  { id: string; acceptedDate?: string }
> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }) =>
      post<{ id: string; status: string; acceptedAt: string }>(
        `/api/app/qa/hope-reconciliation/${id}/accept`,
        body,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.qaHopeRecon() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.qaCompliance() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.qaDashboard() });
    },
  });
}

export function useEodDigest(): UseQueryResult<EodDigest> {
  return useQuery({
    queryKey: queryKeys.qaDigest(),
    queryFn: () => get<EodDigest>('/api/app/qa/reports/digest'),
  });
}

export function useMonthlyRollup(month: string): UseQueryResult<MonthlyRollup> {
  return useQuery({
    queryKey: queryKeys.qaMonthly(month),
    queryFn: () => get<MonthlyRollup>(`/api/app/qa/reports/monthly?month=${month}`),
    enabled: /^\d{4}-\d{2}$/.test(month),
    placeholderData: keepPreviousData,
  });
}

export function useRepeatFindings(): UseQueryResult<RepeatFindingAnalytics> {
  return useQuery({
    queryKey: queryKeys.qaRepeatFindings(),
    queryFn: () => get<RepeatFindingAnalytics>('/api/app/qa/reports/repeat-findings'),
  });
}

export function useSurveyBinder(): UseQueryResult<SurveyBinder> {
  return useQuery({
    queryKey: queryKeys.qaBinder(),
    queryFn: () => get<SurveyBinder>('/api/app/qa/binder'),
  });
}

export function useBinderSnapshots(): UseQueryResult<BinderSnapshotListItem[]> {
  return useQuery({
    queryKey: queryKeys.qaBinderSnapshots(),
    queryFn: () => get<BinderSnapshotListItem[]>('/api/app/qa/binder/snapshots'),
  });
}

export function useBinderSnapshot(id: string | undefined): UseQueryResult<SurveyBinder> {
  return useQuery({
    queryKey: queryKeys.qaBinderSnapshot(id ?? ''),
    queryFn: () => get<SurveyBinder>(`/api/app/qa/binder/snapshots/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateBinderSnapshot(): UseMutationResult<BinderSnapshotListItem, Error, void> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => post<BinderSnapshotListItem>('/api/app/qa/binder/snapshots'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.qaBinderSnapshots() });
    },
  });
}

// --------------------------------------------------------------------------- //
// QA — Check Catalog (configurable audit checks + per-org overrides)
//
// The catalog merges each global CheckDefinition with the org's sparse override
// and returns the resolved, effective config the admin UI edits. Custom checks
// are org-owned; overrides are the per-org delta on a global default.
// --------------------------------------------------------------------------- //

export function useCheckCatalog(orgId: string): UseQueryResult<EffectiveCheckRow[]> {
  return useQuery({
    queryKey: queryKeys.qaChecks(orgId),
    queryFn: () => get<EffectiveCheckRow[]>(`/api/app/qa/checks`),
    enabled: Boolean(orgId),
  });
}

export interface CreateCustomCheckBody {
  label: string;
  instrumentItem: string | null;
  layer: string;
  runnerType: string;
  params: Record<string, unknown>;
  appliesWhen: unknown[] | null;
  rail: string;
  severity: string;
  gatePolicy: string;
  kinds: string[];
  reason: string;
  enabled?: boolean;
}

export function useCreateCustomCheck(
  orgId: string,
): UseMutationResult<EffectiveCheckRow, Error, CreateCustomCheckBody> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      post<EffectiveCheckRow>(`/api/app/qa/checks`, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.qaChecks(orgId) });
    },
  });
}

export interface UpsertOverrideBody {
  enabled?: boolean | null;
  severity?: string | null;
  gatePolicy?: string | null;
  /** Per-org enforcement override (active | evaluate | disabled). */
  enforcement?: string | null;
  paramsOverride?: Record<string, unknown> | null;
  rubricVersion?: number | null;
}

export function useUpsertCheckOverride(
  orgId: string,
): UseMutationResult<EffectiveCheckRow, Error, { id: string; body: UpsertOverrideBody }> {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }) =>
      put<EffectiveCheckRow>(`/api/app/qa/checks/${id}/override`, body),
    onSuccess: (_data, { id }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.qaChecks(orgId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.qaCheckChangeLog(id) });
    },
  });
}

export interface CheckChangeLogEntry {
  id: string;
  organizationId: string | null;
  checkDefinitionId: string;
  action: 'create' | 'update' | 'enable' | 'disable' | 'override' | 'rubric_edit' | 'recommendation';
  fromValue: unknown;
  toValue: unknown;
  /** Optional free-text justification — present only for entries a human
   * deliberately authored (custom-check creation, golden-set correction); null
   * for self-describing config events (override / enforcement / recommendation). */
  reason: string | null;
  actorStaffId: string;
  approvedByStaffId: string | null;
  createdAt: string;
}

/** The check's append-only change log, newest first. Lazy — only fetched when
 * the History disclosure in the drawer is opened (`enabled`). */
export function useCheckChangeLog(
  checkId: string,
  enabled: boolean,
): UseQueryResult<CheckChangeLogEntry[]> {
  return useQuery({
    queryKey: queryKeys.qaCheckChangeLog(checkId),
    queryFn: () => get<CheckChangeLogEntry[]>(`/api/app/qa/checks/${checkId}/change-log`),
    enabled: enabled && Boolean(checkId),
  });
}
export interface CalibrationRubric {
  checkId: string;
  label: string;
  rubricVersion: number;
  gatePolicy: string;
  counts: Record<string, number>;
  latestRun: JudgeEvalRunDto | null;
  /** κ over the run history (oldest→newest) for the dashboard sparkline. */
  kappaHistory: number[];
}

// The list shows the EFFECTIVE (per-org) gate policy and promotion is a per-agency
// act — but the org is now derived server-side from the session, never sent by
// the client. Detail / eval triggers are global (labels + runs are).
export const fetchCalibration = (): Promise<{ rubrics: CalibrationRubric[] }> =>
  get<{ rubrics: CalibrationRubric[] }>(`/api/app/qa/calibration`);

export const fetchCalibrationDetail = (checkId: string): Promise<{
  checkId: string;
  label: string;
  rubricVersion: number;
  counts: Record<string, number>;
  labels: JudgeLabelDto[];
  runs: JudgeEvalRunDto[];
}> => get(`/api/app/qa/calibration/${checkId}`);

export const runCalibrationEval = (checkId: string): Promise<{ runId: string }> =>
  post<{ runId: string }>(`/api/app/qa/calibration/${checkId}/run`, {});

export const runAllCalibrationEvals = (): Promise<{ runIds: string[] }> =>
  post<{ runIds: string[] }>('/api/app/qa/calibration/run-all', {});

export const promoteRubric = (checkId: string, rubricVersion: number): Promise<unknown> =>
  post(`/api/app/qa/calibration/${checkId}/promote`, { rubricVersion });

// One run's per-label outcomes joined to context + provenance (the confusion-cell
// drill-in and per-label overlay). On-demand so the run DTO stays summary-only.
export const fetchCalibrationRunLabels = (
  checkId: string,
  runId: string,
): Promise<{ labels: ScoredLabelDetail[] }> =>
  get<{ labels: ScoredLabelDetail[] }>(`/api/app/qa/calibration/${checkId}/runs/${runId}/labels`);

/** Audited golden-set correction: change one golden label's verdict with a
 * required reason. Golden-only + guarded to llm_rubric checks on the server. */
export const correctGoldenLabel = (
  checkId: string,
  labelId: string,
  goldVerdict: JudgeVerdict,
  reason: string,
): Promise<JudgeLabelDto> =>
  post<JudgeLabelDto>(`/api/app/qa/calibration/${checkId}/labels/${labelId}/correct`, {
    goldVerdict,
    reason,
  });
