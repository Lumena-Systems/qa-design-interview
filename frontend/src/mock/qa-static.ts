import { demoEvaluation } from './rule-evaluation';
import snapshot from './qa-api-snapshot.json';
import { seedReviewQueue } from './qa-review-fixtures';
import { createCorrectionRequest } from './correction-review-cases';
import type { QaCenterTask } from '@/types';

type JsonRecord = Record<string, any>;

let reviewQueue = seedReviewQueue(snapshot.qaCenter as QaCenterTask[]);

let checks: JsonRecord[] = structuredClone(snapshot.checks);
const replayRuns = new Map<string, JsonRecord[]>();
const replayLabels = new Map<string, unknown>();

function sampleFor(checkId: string) {
  const rule = checks.find(c => c.id === checkId);
  if (!rule || Object.hasOwn(snapshot.calibrationDetails, checkId)) return undefined;
  return demoEvaluation({ id: checkId, label: rule.label, rubricVersion: rule.rubricVersion });
}

export function staticQaGet(path: string): unknown | undefined {
  if (path === '/api/app/qa/dashboard') return structuredClone(snapshot.dashboard);
  if (path === '/api/app/qa/compliance') return structuredClone(snapshot.compliance);
  if (path === '/api/app/qa/compliance/summary') return structuredClone(snapshot.complianceSummary);
  if (path === '/api/app/qa-center') return structuredClone(reviewQueue);
  if (path.startsWith('/api/app/staff')) return structuredClone(snapshot.staff);
  if (path === '/api/app/qa/checks') return structuredClone(checks);
  if (path === '/api/app/qa/calibration') return structuredClone(snapshot.calibration);

  const runLabels = path.match(
    /^\/api\/app\/qa\/calibration\/([^/]+)\/runs\/([^/]+)\/labels$/,
  );
  if (runLabels) {
    const checkId = decodeURIComponent(runLabels[1]);
    const runId = decodeURIComponent(runLabels[2]);
    const key = checkId + '/' + runId;
    return structuredClone(replayLabels.get(key) ?? (snapshot.calibrationRunLabels as JsonRecord)[key] ?? { labels: sampleFor(checkId)?.byRun.get(runId) ?? [] });
  }

  const calibration = path.match(/^\/api\/app\/qa\/calibration\/([^/]+)$/);
  if (calibration) {
    const checkId = decodeURIComponent(calibration[1]);
    const detail = (snapshot.calibrationDetails as JsonRecord)[checkId] ?? sampleFor(checkId)?.detail;
    return detail ? structuredClone({ ...detail, runs: [...detail.runs, ...(replayRuns.get(checkId) ?? [])] }) : undefined;
  }

  if (path.includes('/change-log')) {
    return [
      {
        id: 'frozen-change-log',
        organizationId: 'org-frozen',
        checkDefinitionId: path.split('/')[5],
        action: 'create',
        fromValue: null,
        toValue: { enforcement: 'evaluate' },
        reason: 'Initial evaluation period',
        actorStaffId: 'EMPADMIN02',
        approvedByStaffId: null,
        createdAt: snapshot.capturedAt,
      },
    ];
  }

  if (path === '/api/app/qa/hope-reconciliation') return structuredClone(snapshot.hopeReconciliation);
  if (path === '/api/app/qa/binder') return structuredClone(snapshot.binder);
  if (path === '/api/app/qa/binder/snapshots') return structuredClone(snapshot.binderSnapshots);
  if (path === '/api/app/qa/reports/digest') return structuredClone(snapshot.eodDigest);
  if (path.startsWith('/api/app/qa/reports/monthly')) return structuredClone(snapshot.monthly);
  if (path === '/api/app/qa/reports/repeat-findings') return structuredClone(snapshot.repeatFindings);
  return undefined;
}

export function staticQaPost(path: string, body: JsonRecord): unknown | undefined {
  if (path === '/api/app/qa-center/assign') {
    const task = reviewQueue.find((row) => row.id === body.taskId);
    if (!task) return undefined;
    task.assignedTo = body.assignedTo ?? undefined;
    return { ok: true };
  }
  if (path === '/api/app/qa-center/review') {
    const task = reviewQueue.find((row) => row.id === body.taskId);
    if (!task || !['pending', 'resubmitted'].includes(task.status)) return undefined;
    task.status = body.status;
    if (body.status === 'approved') task.reviewDueAt = undefined;
    task.returnReason = body.status === 'returned' ? [body.reason, ...(body.changeRequests ?? [])].filter(Boolean).join('\n') : undefined;
    task.correctionRequest = body.status === 'returned' ? createCorrectionRequest(task, body.changeRequests ?? [], new Date(), body.reason) : undefined;
    task.draftChangeRequests = undefined;
    task.resolvedFindingIds = body.resolvedFindingIds;
    return { ok: true };
  }
  if (path === '/api/app/qa-center/new-audit') {
    const patient = reviewQueue.find((row) => row.referralId === body.referralId);
    if (!patient) return undefined;
    const id = `qa-chart-${crypto.randomUUID()}`;
    const task: QaCenterTask = {
      id, resourceId: id, referralId: patient.referralId, patientName: patient.patientName, mrn: patient.mrn,
      documentType: 'chart-audit', taskLabel: 'Chart audit', branchName: patient.branchName, serviceLine: patient.serviceLine, careTeam: patient.careTeam, reviewTarget: 'Chart review', reviewDueAt: new Date(Date.now() + 7 * 86400000).toISOString(), clinicianName: 'Foster, Robin',
      eventDate: new Date().toISOString(), ageDays: 0, status: 'pending', actionPath: `qa/results/${id}`,
    };
    reviewQueue = [task, ...reviewQueue];
    return structuredClone(task);
  }
  if (path === '/api/app/qa/checks') {
    const created = {
      ...checks[0],
      ...body,
      id: `custom_${Date.now()}`,
      ownerOrgId: 'org-frozen',
      source: 'custom',
      enforcement: 'evaluate',
      shadow: true,
      enabled: body.enabled ?? true,
      isOverridden: false,
      isStale: false,
      version: 1,
      rubricVersion: 1,
    };
    checks = [created, ...checks];
    return structuredClone(created);
  }
  const run = path.match(/^\/api\/app\/qa\/calibration\/([^/]+)\/run$/);
  if (run) {
    const checkId = decodeURIComponent(run[1]);
    const detail = (snapshot.calibrationDetails as JsonRecord)[checkId] ?? sampleFor(checkId)?.detail;
    const previous = detail?.runs.at(-1);
    if (!previous) return undefined;
    const runId = `local-run-${crypto.randomUUID()}`;
    const labels = staticQaGet(`/api/app/qa/calibration/${checkId}/runs/${previous.id}/labels`);
    const now = new Date().toISOString();
    const replay = { ...previous, id: runId, runAt: now, judgeModel: 'Simulated replay', driftFlag: false, mcnemarP: null, triggeredBy: 'demo' };
    replayRuns.set(checkId, [...(replayRuns.get(checkId) ?? []), replay]);
    replayLabels.set(`${checkId}/${runId}`, labels);
    return { runId };
  }
  if (path.includes('/assign') || path.includes('/escalate')) return { ok: true };
  if (path.includes('/binder/snapshots')) {
    return { id: `binder-${Date.now()}`, generatedAt: new Date().toISOString(), generatedBy: 'Robin Foster' };
  }
  return undefined;
}

export function staticQaPut(path: string, body: JsonRecord): unknown | undefined {
  const match = path.match(/^\/api\/app\/qa\/checks\/([^/]+)/);
  if (!match) return undefined;
  const index = checks.findIndex((check) => check.id === decodeURIComponent(match[1]));
  if (index < 0) return undefined;
  const { paramsOverride, ...updates } = body;
  checks[index] = { ...checks[index], ...updates, ...(paramsOverride ? { params: paramsOverride } : {}), isOverridden: true };
  return structuredClone(checks[index]);
}
