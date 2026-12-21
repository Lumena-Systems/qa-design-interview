import { describe, expect, it } from 'vitest';
import type { JudgeEvalRunDto, ScoredLabelDetail } from '@shared/qa-judge-eval';
import snapshot from './qa-api-snapshot.json';
import { staticQaGet } from './qa-static';

describe('Evaluation dashboard', () => {
  it.each(snapshot.checks)('loads the evaluation and examples for $id', ({ id }) => {
    const path = '/api/app/qa/calibration/' + id;
    const detail = staticQaGet(path) as { runs: JudgeEvalRunDto[]; labels: { id: string }[] };
    if (Object.hasOwn(snapshot.calibrationDetails, id)) {
      expect(detail).toEqual(Reflect.get(snapshot.calibrationDetails, id));
      return;
    }
    expect(detail.runs.length).toBeGreaterThan(1);
    for (const run of detail.runs) {
      const { labels } = staticQaGet(path + '/runs/' + run.id + '/labels') as { labels: ScoredLabelDetail[] };
      expect(labels.map(x => x.labelId)).toEqual(detail.labels.map(x => x.id));
      expect(run.nLabels).toBe(labels.length);
      expect(run.nAgree).toBe(labels.filter(x => x.gold === x.judge).length);
      expect(run.falsePassCount).toBe(labels.filter(x => x.gold === 'fail' && x.judge === 'pass').length);
      expect(run.agreementRate).toBe(run.nAgree / labels.length);
      expect(run.confusion.fail.pass).toBe(run.falsePassCount);
    }
  });
});
