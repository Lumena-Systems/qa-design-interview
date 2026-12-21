import { describe, it, expect } from 'vitest';
import type { JudgeEvalRunDto, JudgeVerdict } from '@shared/qa-judge-eval';

import {
  statusBadge,
  fmtPct,
  fmtCi,
  driftExplanation,
  sparklinePoints,
  seriesPoint,
  refLineY,
  gateChecklist,
  blockingGateSentence,
  gateSummary,
  correctness,
  rowInTab,
  defaultLabelTab,
} from './calibration-format';

/** Build a JudgeEvalRunDto with sane defaults, overriding only what a test cares about. */
function makeRun(over: Partial<JudgeEvalRunDto> = {}): JudgeEvalRunDto {
  return {
    id: 'jer-1',
    checkId: 'decline_functional',
    rubricVersion: 1,
    judgeModel: 'm',
    runAt: '2026-05-03T00:00:00.000Z',
    labelScope: 'golden',
    nLabels: 40,
    nDefiniteGold: 38,
    nDefiniteFail: 20,
    nAgree: 36,
    agreementRate: 0.9,
    agreementWilsonLo: 0.8,
    agreementWilsonHi: 0.95,
    cohenKappa: 0.7,
    interRaterKappa: 0.78,
    falsePassCount: 0,
    falsePassRate: 0,
    falsePassWilsonHi: 0.04,
    failRecall: 0.9,
    nAbstain: 1,
    coverageRate: 0.95,
    brierScore: 0.1,
    confusion: {
      pass: { pass: 18, fail: 1, indeterminate: 0 },
      fail: { pass: 0, fail: 19, indeterminate: 1 },
      indeterminate: { pass: 0, fail: 0, indeterminate: 0 },
    },
    status: 'eligible',
    mcnemarP: null,
    driftFlag: false,
    triggeredBy: 't',
    ...over,
  };
}

describe('calibration-format', () => {
  it('maps status to a label + tone', () => {
    expect(statusBadge('eligible').tone).toBe('positive');
    expect(statusBadge('regressed').tone).toBe('critical');
    expect(statusBadge('advisory').tone).toBe('neutral');
    expect(statusBadge('candidate').tone).toBe('warning');
  });
  it('formats percentages and CIs', () => {
    expect(fmtPct(0.903)).toBe('90.3%');
    expect(fmtCi(0.7, 0.95)).toBe('[70.0%, 95.0%]');
  });
});

describe('driftExplanation', () => {
  it('returns null with no prior run', () => {
    expect(driftExplanation(makeRun(), null)).toBeNull();
  });

  it('names false-pass first when it moved, with the McNemar gate inlined', () => {
    const prior = makeRun({ falsePassCount: 0, runAt: '2026-05-03T00:00:00.000Z' });
    const latest = makeRun({ falsePassCount: 2, mcnemarP: 0.012 });
    const s = driftExplanation(latest, prior);
    expect(s).toContain('False-pass rose 0 → 2');
    expect(s).toContain('McNemar p=0.012 < 0.05 alpha');
  });

  it('reports false-pass falling too (direction-aware)', () => {
    const s = driftExplanation(makeRun({ falsePassCount: 1 }), makeRun({ falsePassCount: 3 }));
    expect(s).toContain('False-pass fell 3 → 1');
  });

  it('falls back to the larger of agreement vs κ when false-pass is unchanged', () => {
    // κ moved more than agreement -> κ sentence.
    const prior = makeRun({ agreementRate: 0.9, cohenKappa: 0.7 });
    const latest = makeRun({ agreementRate: 0.89, cohenKappa: 0.5 });
    expect(driftExplanation(latest, prior)).toContain("Cohen's κ fell 0.70 → 0.50");
  });

  it('names agreement when it moved more than κ', () => {
    const prior = makeRun({ agreementRate: 0.9, cohenKappa: 0.7 });
    const latest = makeRun({ agreementRate: 0.7, cohenKappa: 0.69 });
    expect(driftExplanation(latest, prior)).toContain('Agreement fell 90.0% → 70.0%');
  });

  it('returns null when nothing meaningful moved', () => {
    expect(driftExplanation(makeRun(), makeRun())).toBeNull();
  });

  it('shows ≥ when p is at/above alpha', () => {
    const s = driftExplanation(makeRun({ falsePassCount: 1, mcnemarP: 0.2 }), makeRun({ falsePassCount: 0 }));
    expect(s).toContain('McNemar p=0.200 ≥ 0.05 alpha');
  });
});

describe('sparklinePoints', () => {
  it('returns empty for an empty series', () => {
    expect(sparklinePoints([], 60, 16)).toBe('');
  });

  it('pins a single point to the vertical midline across the full width', () => {
    expect(sparklinePoints([0.5], 60, 16)).toBe('1,8.00 59.00,8.00');
  });

  it('maps a rising series so the last point sits higher (smaller y) than the first', () => {
    const pts = sparklinePoints([0, 1], 60, 16).split(' ').map((p) => p.split(',').map(Number));
    expect(pts[0]![1]).toBeGreaterThan(pts[1]![1]); // y inverted: rising value -> lower y
  });

  it('respects a fixed domain so out-of-range stays clamped to the box edges', () => {
    const pts = sparklinePoints([0.6, 0.6], 60, 16, { min: 0, max: 1 });
    // both equal -> same y, within the box
    const ys = pts.split(' ').map((p) => Number(p.split(',')[1]));
    expect(ys[0]).toBeCloseTo(ys[1]!, 5);
    expect(ys[0]!).toBeGreaterThanOrEqual(1);
    expect(ys[0]!).toBeLessThanOrEqual(15);
  });
});

describe('seriesPoint / refLineY', () => {
  it('places a drift dot on the same geometry as the sparkline', () => {
    const domain = { min: 0, max: 1 };
    const p = seriesPoint(1, 2, 1, 60, 16, domain);
    expect(p.x).toBeCloseTo(59, 1);
    expect(p.y).toBeCloseTo(1, 1); // value 1 at top of box
  });

  it('refLineY drops a floor at the right height', () => {
    // floor of 0 in domain 0..1 sits at the bottom (max y).
    expect(refLineY(0, 16, { min: 0, max: 1 })).toBeCloseTo(15, 1);
    expect(refLineY(1, 16, { min: 0, max: 1 })).toBeCloseTo(1, 1);
  });
});

describe('gateChecklist', () => {
  it('passes every hard gate for an eligible-shaped run', () => {
    const rows = gateChecklist(makeRun());
    const hard = rows.filter((r) => !r.advisory);
    expect(hard.every((r) => r.pass === true)).toBe(true);
    expect(blockingGateSentence(makeRun())).toBeNull();
  });

  it('marks the false-pass row failed and produces a blocking sentence', () => {
    const run = makeRun({ falsePassCount: 2 });
    const rows = gateChecklist(run);
    const fp = rows.find((r) => r.key === 'maxObservedFalsePass');
    expect(fp?.pass).toBe(false);
    expect(blockingGateSentence(run)).toContain('false-pass count is 2');
  });

  it('keeps the Wilson-hi target advisory (never blocks)', () => {
    const advisory = gateChecklist(makeRun()).find((r) => r.key === 'falsePassWilsonHiTarget');
    expect(advisory?.advisory).toBe(true);
    expect(advisory?.pass).toBeNull();
    // Even a sky-high wilson hi must not produce a block (advisory only).
    expect(blockingGateSentence(makeRun({ falsePassWilsonHi: 0.99 }))).toBeNull();
  });

  it('blocks on too-few labels', () => {
    expect(blockingGateSentence(makeRun({ nLabels: 10 }))).toContain('golden labels is 10');
  });
});

describe('gateSummary', () => {
  it('counts every hard gate passing for an eligible run, with no blocker', () => {
    const s = gateSummary(makeRun());
    expect(s).toEqual({ passed: 5, total: 5, blocker: null, eligible: true });
  });

  it('drops the passed count and surfaces the blocker when false-pass fails', () => {
    const s = gateSummary(makeRun({ falsePassCount: 2, status: 'advisory' }));
    expect(s.total).toBe(5);
    expect(s.passed).toBe(4);
    expect(s.eligible).toBe(false);
    expect(s.blocker).toContain('false-pass count is 2');
  });

  it('excludes the advisory Wilson-hi target from the gate count', () => {
    // total is the hard-gate count (5), never 6 — the advisory row is display-only.
    expect(gateSummary(makeRun({ falsePassWilsonHi: 0.99 })).total).toBe(5);
  });
});

describe('correctness / tab filtering', () => {
  const mk = (gold: JudgeVerdict, judge: JudgeVerdict) => ({ gold, judge });

  it('classifies match / mismatch / indeterminate, never folding indeterminate into mismatch', () => {
    expect(correctness('fail', 'fail')).toBe('match');
    expect(correctness('fail', 'pass')).toBe('mismatch');
    expect(correctness('fail', 'indeterminate')).toBe('indeterminate');
    expect(correctness('pass', 'indeterminate')).toBe('indeterminate');
  });

  it('wrong tab excludes indeterminate; falsePass is only gold=fail/judge=pass', () => {
    expect(rowInTab(mk('fail', 'pass'), 'wrong')).toBe(true);
    expect(rowInTab(mk('fail', 'indeterminate'), 'wrong')).toBe(false);
    expect(rowInTab(mk('fail', 'pass'), 'falsePass')).toBe(true);
    expect(rowInTab(mk('pass', 'fail'), 'falsePass')).toBe(false);
    expect(rowInTab(mk('fail', 'indeterminate'), 'indeterminate')).toBe(true);
    expect(rowInTab(mk('fail', 'pass'), 'all')).toBe(true);
  });

  it('defaults to false-pass first, then any mismatch, else all', () => {
    // false-pass present -> falsePass wins over a plain mismatch.
    expect(defaultLabelTab([mk('pass', 'fail'), mk('fail', 'pass')])).toBe('falsePass');
    // a definite mismatch but no false-pass -> wrong.
    expect(defaultLabelTab([mk('fail', 'fail'), mk('pass', 'fail')])).toBe('wrong');
    // only matches / indeterminate -> all.
    expect(defaultLabelTab([mk('fail', 'fail'), mk('pass', 'indeterminate')])).toBe('all');
    expect(defaultLabelTab([])).toBe('all');
  });
});
