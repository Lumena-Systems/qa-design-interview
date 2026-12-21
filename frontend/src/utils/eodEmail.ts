/**
 * EOD briefing prose — the written lede and copy-as-email body for the QA
 * Reports "End of day" view. Replaces the hand-written EOD email the QA
 * Coordinator sends the CCO. Pure and deterministic: the date label is a
 * parameter, never Date.now().
 */

import type { EodDigest } from '@shared/qa-reports';

export interface EodLedeParts {
  /** The late-count sentence — the part the briefing renders in alarm red. */
  alarm: string;
  /** The activity sentence(s) that follow. */
  rest: string;
}

const NUMBER_WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
] as const;

/** Number-words for 0–10, digits beyond — newsroom style. */
function numberWord(n: number): string {
  return n >= 0 && n <= 10 ? NUMBER_WORDS[n] : String(n);
}

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function alarmSentence(digest: EodDigest): string {
  const { overdue, newlyOverdue } = digest.clocks;
  if (overdue === 0) return 'No deadlines are late.';
  const lateCount = `${capitalize(numberWord(overdue))} ${overdue === 1 ? 'deadline is' : 'deadlines are'} late`;
  const newly = newlyOverdue === 0 ? 'none' : numberWord(newlyOverdue);
  return `${lateCount} — ${newly} newly today.`;
}

function activitySentence(digest: EodDigest): string {
  const { signOffsToday, mitigationsToday } = digest.activity;
  const escalations = digest.escalationsToday;
  const signOffs = `signed off ${numberWord(signOffsToday)} ${signOffsToday === 1 ? 'audit' : 'audits'}`;
  const mitigations = `mitigated ${numberWord(mitigationsToday)} ${mitigationsToday === 1 ? 'finding' : 'findings'}`;
  const escSentence =
    escalations > 0
      ? ` ${capitalize(numberWord(escalations))} ${escalations === 1 ? 'escalation was' : 'escalations were'} logged.`
      : '';
  return `The team ${signOffs} and ${mitigations}.${escSentence}`;
}

/** The lede split for emphasis — alarm sentence vs. the rest. */
export function formatEodLedeParts(digest: EodDigest): EodLedeParts {
  return { alarm: alarmSentence(digest), rest: activitySentence(digest) };
}

/** One-paragraph written lede with the numbers inside sentences. */
export function formatEodLede(digest: EodDigest): string {
  const { alarm, rest } = formatEodLedeParts(digest);
  return `${alarm} ${rest}`;
}

function atRiskLines(digest: EodDigest): string[] {
  const rows =
    digest.atRisk.length === 0
      ? ['None — all deadlines on track.']
      : digest.atRisk.map(
          (row) => `- ${row.patientLast ?? 'Agency'} — ${row.requirement} (−${Math.abs(row.daysLeft)}d)`,
        );
  const { blockedCharts, openHighFindings } = digest.audits;
  return [...rows, `${blockedCharts} blocked charts · ${openHighFindings} open high findings`];
}

/** Plain-text email body — what "Copy as email" puts on the clipboard. */
export function formatEodEmail(digest: EodDigest, dateLabel: string): string {
  return [
    `QA end-of-day briefing — ${dateLabel}`,
    '',
    formatEodLede(digest),
    '',
    'AT RISK',
    ...atRiskLines(digest),
    '',
    "TODAY'S ACTIVITY",
    `- Sign-offs: ${digest.activity.signOffsToday} (${digest.activity.signOffsYesterday} yesterday)`,
    `- Mitigations: ${digest.activity.mitigationsToday} (${digest.activity.mitigationsYesterday} yesterday)`,
    `- Escalations: ${digest.escalationsToday}`,
  ].join('\n');
}
