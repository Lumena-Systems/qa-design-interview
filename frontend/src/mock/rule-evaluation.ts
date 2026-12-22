import type { JudgeEvalRunDto, JudgeLabelDto, ScoredLabelDetail } from '@shared/qa-judge-eval';

type Rule = { id: string; label: string; rubricVersion?: number };

// Simulated LLM cases. Saved evaluations take precedence over these examples.
function context(rule: Rule, i: number, passes: boolean) {
  const prefix = 'Chart ' + (101 + i) + ' · ';
  if (rule.id === 'cti_present') {
    const examples = passes ? [
      'A CTI document is filed for the current benefit period.',
      'Certification of terminal illness is present in the current admission packet.',
      'The current period has a CTI in the certification section of the chart.',
    ] : [
      'The chart has a plan of care and admission note, but no CTI.',
      'The only CTI on file belongs to a previous benefit period.',
      'The CTI is mentioned in a visit note but the document is absent.',
    ];
    return prefix + examples[Math.floor(i / 2) % examples.length];
  }
  if (rule.id === 'cti_admission' || rule.id === 'cti_recert') {
    const period = rule.id === 'cti_admission' ? 'admission' : 'recertification';
    const examples = passes ? [
      'The physician signed the CTI and included an individualized narrative.',
      'The signed CTI and its signed narrative addendum cover the same benefit period.',
      'The chart contains a signed CTI with the physician’s narrative on the second page.',
    ] : [
      'The narrative is complete, but the physician signature line is blank.',
      'The physician signed the CTI. The narrative field is empty and no addendum is attached.',
      'The only signed CTI in the chart covers a different benefit period.',
    ];
    return prefix + 'Hospice ' + period + '. ' + examples[Math.floor(i / 2) % examples.length];
  }
  const evidence = passes
    ? ['Confirmed in the signed record.', 'Verified against the supporting documentation.', 'Confirmed after chart reconciliation.']
    : ['Required evidence is missing.', 'The chart contradicts the requirement.', 'Reviewer confirmed an unresolved exception.'];
  return prefix + rule.label + ' — ' + evidence[Math.floor(i / 2) % evidence.length];
}

function wilson(k: number, n: number) {
  const z = 1.96;
  const p = k / n;
  const center = p + z * z / (2 * n);
  const radius = z * Math.sqrt((p * (1 - p) + z * z / (4 * n)) / n);
  return [(center - radius) / (1 + z * z / n), (center + radius) / (1 + z * z / n)];
}

export function demoEvaluation(rule: Rule) {
  const checkId = rule.id;
  const rubricVersion = rule.rubricVersion ?? 1;
  const judgeModel = 'Simulated LLM';
  const labels: JudgeLabelDto[] = Array.from({ length: 48 }, (_, i) => ({
    id: checkId + '-case-' + i, checkId, rubricVersion, judgeModel,
    source: 'golden', goldVerdict: i % 2 ? 'pass' : 'fail', secondGoldVerdict: null,
    contextText: context(rule, i, Boolean(i % 2)), contextHash: checkId + '-' + i,
    referralId: null, note: null, createdBy: 'Demo reviewer',
  }));
  const byRun = new Map<string, ScoredLabelDetail[]>();
  const runs: JudgeEvalRunDto[] = [1, 4, 7, 10, 13].map((day, index) => {
    const id = checkId + '-sample-' + day;
    const confusion = {
      pass: { pass: 0, fail: 0, indeterminate: 0 },
      fail: { pass: 0, fail: 0, indeterminate: 0 },
      indeterminate: { pass: 0, fail: 0, indeterminate: 0 },
    };
    const errors = 10 - 2 * index + checkId.length % 3;
    const scored = labels.map(({ id: labelId, goldVerdict: gold, contextText, source, secondGoldVerdict }, i): ScoredLabelDetail => {
      const judge = i < errors ? (gold === 'fail' ? 'pass' : 'fail') : gold;
      confusion[gold][judge]++;
      return { labelId, gold, judge, contextText, source, secondGoldVerdict };
    });
    byRun.set(id, scored);
    const nLabels = labels.length;
    const nDefiniteFail = confusion.fail.fail + confusion.fail.pass;
    const falsePassCount = confusion.fail.pass;
    const nAgree = confusion.pass.pass + confusion.fail.fail;
    const agreementRate = nAgree / nLabels;
    const [agreementWilsonLo, agreementWilsonHi] = wilson(nAgree, nLabels);
    return {
      id, checkId, rubricVersion, judgeModel, labelScope: 'golden',
      runAt: new Date(Date.UTC(2026, 6, day, 16)).toISOString(),
      nLabels, nDefiniteGold: nLabels, nDefiniteFail, nAgree, agreementRate,
      agreementWilsonLo, agreementWilsonHi, confusion,
      // Balanced binary gold labels give 50% chance agreement.
      cohenKappa: 2 * agreementRate - 1, interRaterKappa: null,
      falsePassCount, falsePassRate: falsePassCount / nDefiniteFail,
      falsePassWilsonHi: wilson(falsePassCount, nDefiniteFail)[1],
      failRecall: confusion.fail.fail / nDefiniteFail, nAbstain: 0, coverageRate: 1,
      brierScore: null, status: 'advisory', mcnemarP: null, driftFlag: false, triggeredBy: 'demo',
    };
  });
  return {
    detail: { checkId, label: rule.label, rubricVersion, counts: { golden: labels.length }, labels, runs },
    byRun,
  };
}
