import { useState } from 'react';
import { Button, cn } from '@lumena/ui';
import type { EffectiveCheckRow } from '@shared/qa-check-catalog';
import { CHECK_TYPE_META } from './check-type-config';

function words(value: unknown) {
  return String(value).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ')
    .replace(/\b(cti|poc|idg|rn|f2f|hope|iqies|huv1|huv2)\b/gi, s => s.toUpperCase());
}

export function criteriaFor(row: Pick<EffectiveCheckRow, 'runnerType' | 'params' | 'label'>) {
  const p = row.params as Record<string, unknown>;
  if (row.runnerType === 'presence' && p.artifactType) {
    const items = ['Document present · ' + words(p.artifactType)];
    if (p.mustBeSigned) items.push('Required signature present');
    if (p.field || p.mustBeNonEmpty) items.push('Content present · ' + words(p.field || 'document'));
    return items;
  }
  return [row.label];
}

type Answer = 'Yes' | 'No' | 'Unknown';

export function RuleEvaluation({ row }: { row: EffectiveCheckRow }) {
  const criteria = criteriaFor(row);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const failed = criteria.filter((_, i) => answers[i] === 'No');
  const remaining = criteria.filter((_, i) => !answers[i]).length;
  const result = remaining ? 'Awaiting review' : failed.length ? 'Fail' :
    Object.values(answers).includes('Unknown') ? 'Indeterminate' : 'Pass';
  return (
    <section className="flex flex-col gap-5 text-sm">
      <div>
        <h2 className="font-semibold">Manual evaluation</h2>
        <p className="mt-1 text-muted-foreground">Test a sample case against this rule. Your answers stay in this preview and do not change enforcement or patient records.</p>
      </div>
      <div className="rounded-lg border border-border">
        <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
          <h3 className="font-semibold">Does the case meet each requirement?</h3>
          <Button variant="ghost" size="sm" disabled={!Object.keys(answers).length} onClick={() => setAnswers({})}>Reset</Button>
        </div>
        {criteria.map((item, i) => (
          <div key={item} className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-4 py-4">
            <span>{item}</span>
            <div role="group" aria-label={item} className="flex gap-1 rounded-md bg-muted p-1">
              {(['Yes', 'No', 'Unknown'] as const).map(choice => (
                <button key={choice} aria-pressed={answers[i] === choice}
                  onClick={() => setAnswers(prev => ({ ...prev, [i]: choice }))}
                  className={cn('rounded px-4 py-1.5 text-xs font-medium', answers[i] === choice ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-background')}>
                  {choice}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div role="status" className="flex flex-wrap items-center gap-3 px-4 py-4">
          <strong className={cn(result === 'Fail' && 'text-destructive', result === 'Pass' && 'text-success')}>{result}</strong>
          <span className="text-muted-foreground">{remaining ? (criteria.length - remaining) + ' of ' + criteria.length + ' reviewed' : failed.length ? failed.join(' · ') : result === 'Pass' ? 'All requirements met' : 'More evidence needed'}</span>
        </div>
      </div>
      <h3 className="font-semibold">Rule details · {CHECK_TYPE_META[row.runnerType].label}</h3>
      <dl className="grid grid-cols-[minmax(120px,1fr)_3fr] gap-x-4 gap-y-3">
        {Object.entries(row.params ?? {}).map(([name, value]) => (
          <div className="contents" key={name}>
            <dt className="text-muted-foreground first-letter:uppercase">{words(name)}</dt>
            <dd className="break-words">{typeof value === 'boolean' ? (value ? 'Yes' : 'No') : Array.isArray(value) ? value.map(words).join(', ') : words(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
