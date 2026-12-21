import { demoEvaluation } from './rule-evaluation';
import snapshot from './qa-api-snapshot.json';

type JsonRecord = Record<string, any>;

let checks: JsonRecord[] = structuredClone(snapshot.checks);

function sampleFor(checkId: string) {
  const rule = checks.find(c => c.id === checkId);
  if (!rule || Object.hasOwn(snapshot.calibrationDetails, checkId)) return undefined;
  return demoEvaluation({ id: checkId, label: rule.label, rubricVersion: rule.rubricVersion });
}

export function staticQaGet(path: string): unknown | undefined {
  if (path === '/api/app/qa/dashboard') return structuredClone(snapshot.dashboard);
  if (path === '/api/app/qa/compliance') return structuredClone(snapshot.compliance);
  if (path === '/api/app/qa/compliance/summary') return structuredClone(snapshot.complianceSummary);
  if (path === '/api/app/qa-center') return structuredClone(snapshot.qaCenter);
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
    return structuredClone((snapshot.calibrationRunLabels as JsonRecord)[key] ?? { labels: sampleFor(checkId)?.byRun.get(runId) ?? [] });
  }

  const calibration = path.match(/^\/api\/app\/qa\/calibration\/([^/]+)$/);
  if (calibration) {
    const checkId = decodeURIComponent(calibration[1]);
    return structuredClone((snapshot.calibrationDetails as JsonRecord)[checkId] ?? sampleFor(checkId)?.detail);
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
  if (path === '/api/app/qa/checks') {
    const created = {
      ...checks[0],
      ...body,
      id: `custom_${Date.now()}`,
      ownerOrgId: 'org-frozen',
      source: 'custom',
      enforcement: 'evaluate',
      shadow: true,
      enabled: true,
      isOverridden: false,
      isStale: false,
      version: 1,
      rubricVersion: 1,
    };
    checks = [created, ...checks];
    return structuredClone(created);
  }
  if (path.includes('/run')) return { runId: `local-run-${Date.now()}` };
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
  checks[index] = { ...checks[index], ...body, isOverridden: true };
  return structuredClone(checks[index]);
}
