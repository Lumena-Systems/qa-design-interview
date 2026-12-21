import { describe, expect, it } from 'vitest';

import type { EffectiveCheckRow } from '@shared/qa-check-catalog';

import { buildOverrideBody } from './check-fail-mode';

const row: EffectiveCheckRow = {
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
  enforcement: 'active',
  shadow: false,
  enabled: true,
  isOverridden: false,
  isStale: false,
};

describe('buildOverrideBody', () => {
  it('omits enabled and severity when unchanged (only the delta is stored)', () => {
    const body = buildOverrideBody(row, {
      enabled: row.enabled,
      severity: row.severity,
    });
    expect(body).toEqual({});
    expect('enabled' in body).toBe(false);
    expect('severity' in body).toBe(false);
  });

  it('includes a toggled enabled state when it differs from the baseline', () => {
    const body = buildOverrideBody(row, {
      enabled: false,
      severity: row.severity,
    });
    expect(body.enabled).toBe(false);
    expect('severity' in body).toBe(false);
  });

  it('includes a changed severity when it differs from the baseline', () => {
    const body = buildOverrideBody(row, {
      enabled: row.enabled,
      severity: 'mid',
    });
    expect(body.severity).toBe('mid');
    expect('enabled' in body).toBe(false);
  });

  it('includes both enabled and severity when both change', () => {
    const body = buildOverrideBody(row, {
      enabled: false,
      severity: 'mid',
    });
    expect(body).toEqual({
      enabled: false,
      severity: 'mid',
    });
  });

  it('emits gatePolicy in the delta only when it changes', () => {
    const advisoryRow = { ...row, gatePolicy: 'advisory' as const };
    const unchanged = buildOverrideBody(advisoryRow, {
      gatePolicy: 'advisory',
    });
    expect('gatePolicy' in unchanged).toBe(false);

    const changed = buildOverrideBody(advisoryRow, {
      gatePolicy: 'override_with_reason',
    });
    expect(changed.gatePolicy).toBe('override_with_reason');
  });

  it('treats an absent field as unchanged (back-compat with enabled/severity-only callers)', () => {
    const body = buildOverrideBody(row, {});
    expect(body).toEqual({});
  });

  it('omits enforcement when it matches the resolved state (active row → active)', () => {
    const body = buildOverrideBody(row, { enforcement: 'active' });
    expect('enforcement' in body).toBe(false);
  });

  it('emits enforcement=evaluate (shadow) in the delta when changed', () => {
    const body = buildOverrideBody(row, { enforcement: 'evaluate' });
    expect(body.enforcement).toBe('evaluate');
  });

  it('emits enforcement=disabled in the delta when changed', () => {
    const body = buildOverrideBody(row, { enforcement: 'disabled' });
    expect(body.enforcement).toBe('disabled');
  });
});
