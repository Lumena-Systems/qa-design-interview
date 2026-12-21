import { describe, expect, it } from 'vitest';

import type { EffectiveCheckRow } from '@shared/qa-check-catalog';
import type { CalibrationRubric } from '@/api';

import {
  activeFilterCount,
  calibrationStatusMap,
  describeChangeLogEntry,
  emptyFilters,
  enforcementDisplay,
  enforcementState,
  filterRows,
  gatePolicyCeiling,
  gatePolicyChip,
  isGatePolicyAllowed,
  matchesFilters,
  matchesQuery,
  overrideStatesForRow,
  rubricByCheckMap,
  type CatalogFilters,
} from './check-catalog-format';

function row(overrides: Partial<EffectiveCheckRow> = {}): EffectiveCheckRow {
  return {
    id: 'cti_admission',
    ownerOrgId: null,
    instrumentItem: '1a',
    layer: 'compliance',
    label: 'CTI (admission)',
    runnerType: 'presence',
    params: {},
    appliesWhen: null,
    rail: 'clinical',
    severity: 'high',
    gatePolicy: 'hard_block',
    citationId: 'cti_complete',
    agencyPolicy: false,
    kinds: ['admission'],
    source: 'seed',
    version: 1,
    rubricVersion: 1,
    enabled: true,
    enforcement: 'active',
    shadow: false,
    isOverridden: false,
    isStale: false,
    ...overrides,
  };
}

function filters(overrides: Partial<CatalogFilters> = {}): CatalogFilters {
  return { ...emptyFilters(), ...overrides };
}

describe('gatePolicyChip', () => {
  it('maps hard_block to a critical red chip', () => {
    const chip = gatePolicyChip('hard_block');
    expect(chip.tone).toBe('critical');
    expect(chip.chipClass).toContain('red');
    expect(chip.dotClass).toContain('red');
  });
  it('maps override_with_reason to an amber warning chip and names it the ceiling meaning', () => {
    const chip = gatePolicyChip('override_with_reason');
    expect(chip.tone).toBe('warning');
    expect(chip.chipClass).toContain('amber');
    expect(chip.meaning).toMatch(/documented reason/i);
  });
  it('maps advisory to a neutral gray chip that never gates', () => {
    const chip = gatePolicyChip('advisory');
    expect(chip.tone).toBe('neutral');
    expect(chip.meaning).toMatch(/never holds the claim/i);
  });
});

describe('gate-policy ceiling enforcement', () => {
  it('caps an llm_rubric judge at override_with_reason', () => {
    expect(gatePolicyCeiling('llm_rubric')).toBe('override_with_reason');
    expect(isGatePolicyAllowed('llm_rubric', 'hard_block')).toBe(false);
    expect(isGatePolicyAllowed('llm_rubric', 'override_with_reason')).toBe(true);
    expect(isGatePolicyAllowed('llm_rubric', 'advisory')).toBe(true);
  });
  it('lets a deterministic runner reach hard_block', () => {
    expect(gatePolicyCeiling('presence')).toBe('hard_block');
    expect(isGatePolicyAllowed('presence', 'hard_block')).toBe(true);
  });
});

describe('enforcementState', () => {
  it('derives active from an enabled row', () => {
    expect(enforcementState({ enabled: true })).toBe('active');
  });
  it('derives disabled from a disabled row', () => {
    expect(enforcementState({ enabled: false })).toBe('disabled');
  });
  it('has a distinct sky dot for the (backend-pending) evaluate state', () => {
    expect(enforcementDisplay('evaluate').dotClass).toContain('sky');
    expect(enforcementDisplay('active').dotClass).toContain('green');
    expect(enforcementDisplay('disabled').label).toBe('Disabled');
  });
});

describe('overrideStatesForRow', () => {
  it('marks an unmodified default inherited only', () => {
    expect(overrideStatesForRow(row())).toEqual(['inherited']);
  });
  it('marks an override as overridden (not inherited)', () => {
    expect(overrideStatesForRow(row({ isOverridden: true }))).toEqual(['overridden']);
  });
  it('marks a stale override as both overridden and base_changed', () => {
    expect(overrideStatesForRow(row({ isOverridden: true, isStale: true }))).toEqual([
      'overridden',
      'base_changed',
    ]);
  });
});

describe('matchesQuery', () => {
  it('matches everything for an empty / whitespace query', () => {
    expect(matchesQuery(row(), '')).toBe(true);
    expect(matchesQuery(row(), '   ')).toBe(true);
  });
  it('matches the label case-insensitively', () => {
    expect(matchesQuery(row({ label: 'Functional decline' }), 'DECLINE')).toBe(true);
  });
  it('matches the instrument item and citation id', () => {
    expect(matchesQuery(row({ instrumentItem: '18b' }), '18b')).toBe(true);
    expect(matchesQuery(row({ citationId: 'cti_complete' }), 'cti_')).toBe(true);
  });
  it('rejects a non-matching query', () => {
    expect(matchesQuery(row({ label: 'CTI' }), 'zzz')).toBe(false);
  });
  it('tolerates null instrument item / citation', () => {
    expect(matchesQuery(row({ instrumentItem: null, citationId: null, label: 'x' }), 'x')).toBe(true);
  });
});

describe('matchesFilters', () => {
  it('passes a row with no active facets', () => {
    expect(matchesFilters(row(), filters())).toBe(true);
  });
  it('filters by runner type', () => {
    expect(matchesFilters(row({ runnerType: 'llm_rubric' }), filters({ runnerTypes: new Set(['llm_rubric']) }))).toBe(true);
    expect(matchesFilters(row({ runnerType: 'presence' }), filters({ runnerTypes: new Set(['llm_rubric']) }))).toBe(false);
  });
  it('filters by gate policy', () => {
    expect(matchesFilters(row({ gatePolicy: 'hard_block' }), filters({ gatePolicies: new Set(['hard_block']) }))).toBe(true);
    expect(matchesFilters(row({ gatePolicy: 'advisory' }), filters({ gatePolicies: new Set(['hard_block']) }))).toBe(false);
  });
  it('filters by override state (overridden)', () => {
    expect(matchesFilters(row({ isOverridden: true }), filters({ overrideStates: new Set(['overridden']) }))).toBe(true);
    expect(matchesFilters(row({ isOverridden: false }), filters({ overrideStates: new Set(['overridden']) }))).toBe(false);
    expect(matchesFilters(row({ isOverridden: false }), filters({ overrideStates: new Set(['inherited']) }))).toBe(true);
  });
  it('ANDs facets together with the query', () => {
    const f = filters({ query: 'cti', runnerTypes: new Set(['presence']), severities: new Set(['high']) });
    expect(matchesFilters(row(), f)).toBe(true);
    expect(matchesFilters(row({ severity: 'mid' }), f)).toBe(false);
  });
});

describe('filterRows + activeFilterCount', () => {
  it('preserves input order and drops non-matches', () => {
    const rows = [row({ id: 'a', severity: 'high' }), row({ id: 'b', severity: 'mid' })];
    expect(filterRows(rows, filters({ severities: new Set(['mid']) })).map((r) => r.id)).toEqual(['b']);
  });
  it('counts the query as one active dimension plus each facet selection', () => {
    expect(activeFilterCount(emptyFilters())).toBe(0);
    expect(
      activeFilterCount(
        filters({ query: 'cti', runnerTypes: new Set(['presence', 'llm_rubric']), severities: new Set(['high']) }),
      ),
    ).toBe(4);
  });
});

describe('calibration maps', () => {
  const rubrics: CalibrationRubric[] = [
    {
      checkId: 'decline_functional',
      label: 'Functional decline',
      rubricVersion: 3,
      gatePolicy: 'advisory',
      counts: {},
      kappaHistory: [],
      latestRun: {
        id: 'r1', checkId: 'decline_functional', rubricVersion: 3,
        judgeModel: 'claude-sonnet-4-6', runAt: '2026-06-15T00:00:00Z',
        labelScope: 'golden', nLabels: 40, nDefiniteGold: 40, nDefiniteFail: 20,
        nAgree: 40, agreementRate: 1, agreementWilsonLo: 0.91, agreementWilsonHi: 1,
        cohenKappa: 1, interRaterKappa: null, falsePassCount: 0, falsePassRate: 0,
        falsePassWilsonHi: 0.09, failRecall: 1, nAbstain: 0, coverageRate: 1,
        brierScore: null,
        confusion: { pass: { pass: 20, fail: 0, indeterminate: 0 }, fail: { pass: 0, fail: 20, indeterminate: 0 }, indeterminate: { pass: 0, fail: 0, indeterminate: 0 } },
        status: 'eligible', mcnemarP: null, driftFlag: false, triggeredBy: 'test',
      },
    },
    {
      checkId: 'outcome_symptom_control',
      label: 'Symptom control',
      rubricVersion: 2,
      gatePolicy: 'advisory',
      counts: {},
      kappaHistory: [],
      latestRun: null,
    },
  ];

  it('maps only checks with a latest run to their status', () => {
    const map = calibrationStatusMap(rubrics);
    expect(map.get('decline_functional')).toBe('eligible');
    expect(map.has('outcome_symptom_control')).toBe(false);
  });
  it('maps every rubric to its full record by check id', () => {
    const map = rubricByCheckMap(rubrics);
    expect(map.get('decline_functional')?.rubricVersion).toBe(3);
    expect(map.get('outcome_symptom_control')?.label).toBe('Symptom control');
  });
  it('handles undefined rubrics', () => {
    expect(calibrationStatusMap(undefined).size).toBe(0);
    expect(rubricByCheckMap(undefined).size).toBe(0);
  });
});

describe('describeChangeLogEntry', () => {
  it('phrases a system recommendation shift as an "Eval calibrated" event', () => {
    const d = describeChangeLogEntry({
      action: 'recommendation',
      toValue: { gatePolicy: 'override_with_reason' },
      actorStaffId: 'system',
    });
    expect(d.system).toBe(true);
    expect(d.actor).toBe('System');
    expect(d.summary).toBe('Eval calibrated — recommendation changed to Hold claim');
  });

  it('lists the governed fields a user override set, attributed to the actor', () => {
    const d = describeChangeLogEntry({
      action: 'override',
      toValue: { gatePolicy: 'hard_block', enforcement: 'evaluate', severity: 'high', enabled: null },
      actorStaffId: 'stf-susan',
    });
    expect(d.system).toBe(false);
    expect(d.actor).toBe('stf-susan');
    expect(d.summary).toBe('Set gate policy → Hard block, enforcement → evaluate, severity → high');
  });

  it('reads an all-null override (adopting the recommendation) as a reset', () => {
    const d = describeChangeLogEntry({
      action: 'override',
      toValue: { gatePolicy: null, enforcement: null, severity: null, enabled: null },
      actorStaffId: 'stf-1',
    });
    expect(d.summary).toBe('Reset to the recommended defaults');
  });

  it('flags an enabled=false override as turning the check off', () => {
    const d = describeChangeLogEntry({
      action: 'override',
      toValue: { gatePolicy: null, enforcement: null, severity: null, enabled: false },
      actorStaffId: 'stf-1',
    });
    expect(d.summary).toBe('Set status → off');
  });

  it('phrases create as a plain event', () => {
    expect(describeChangeLogEntry({ action: 'create', toValue: {}, actorStaffId: 'stf-1' }).summary).toBe(
      'Created this check',
    );
  });
});
