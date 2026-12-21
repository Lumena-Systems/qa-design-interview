import { Check, ClipboardCheck, X } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@lumena/ui';

import { PageHeader } from '@/components/ehr/PageHeader';
import { useRegisterBreadcrumb } from '@/hooks/useRegisterBreadcrumb';

const NOTE_RESULTS = [
  { accepted: false, label: 'Plan-of-care change reflects documented status', type: 'LLM rubric', reason: 'The note documents worsening dyspnea but the plan of care contains no corresponding intervention update.' },
  { accepted: true, label: 'Signed visit note is present', type: 'Presence', reason: 'Signed by Rachel Kim, RN on June 18 at 4:42 PM.' },
  { accepted: true, label: 'Visit occurred within ordered frequency', type: 'Cadence', reason: 'Second of two ordered skilled nursing visits completed this week.' },
  { accepted: false, label: 'Medication reconciliation matches profile', type: 'Cross-artifact consistency', reason: 'Furosemide 20 mg appears in the narrative but is absent from the active medication profile.' },
  { accepted: true, label: 'Pain score follow-up documented', type: 'Quantified threshold', reason: 'Pain score of 7 was followed by intervention and reassessment to 3.' },
  { accepted: true, label: 'Terminal diagnosis is consistent', type: 'Cross-artifact consistency', reason: 'Hospice diagnosis and claim both identify end-stage COPD.' },
  { accepted: false, label: 'Note signed inside agency window', type: 'Timeliness window', reason: 'Signature occurred 9 days after the visit; agency policy is 7 days.' },
  { accepted: true, label: 'Functional decline is substantiated', type: 'LLM rubric', reason: 'Narrative connects reduced ambulation, increased assistance, and PPS decline.' },
];

const NOTE_META: Record<string, { patient: string; mrn: string; note: string; author: string; date: string }> = {
  'VN-24091': { patient: 'Maria Rodriguez', mrn: 'MRN-10284', note: 'Skilled nursing visit note', author: 'Rachel Kim, RN', date: 'June 18, 2026' },
  'VN-24088': { patient: 'James Wilson', mrn: 'MRN-10731', note: 'Hospice RN visit note', author: 'Nina Patel, RN', date: 'June 18, 2026' },
  'VN-24053': { patient: 'Linda Chen', mrn: 'MRN-10556', note: 'Physical therapy visit note', author: 'Owen Clarke, PT', date: 'June 16, 2026' },
};

export function StaticQaResultPage() {
  const { noteId = 'VN-24091' } = useParams();
  const meta = NOTE_META[noteId] ?? NOTE_META['VN-24091']!;
  useRegisterBreadcrumb(meta.patient);
  const accepted = NOTE_RESULTS.filter((result) => result.accepted).length;
  const rejected = NOTE_RESULTS.length - accepted;

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        icon={ClipboardCheck}
        leading={<Link to="/app/clinical/qa" className="text-sm text-muted-foreground hover:text-foreground">← QA Center</Link>}
        title={meta.patient}
        subtitle={`${meta.mrn} · ${meta.note} · ${meta.author} · ${meta.date}`}
        actions={<div className="flex gap-2"><Button variant="outline" size="sm">Return to clinician</Button><Button size="sm">Approve note</Button></div>}
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 sm:w-[360px]">
            <Card className="gap-1 py-4"><CardContent><p className="text-2xl font-semibold tabular-nums text-emerald-700">{accepted}</p><p className="text-xs text-muted-foreground">Accepted checks</p></CardContent></Card>
            <Card className="gap-1 py-4"><CardContent><p className="text-2xl font-semibold tabular-nums text-red-700">{rejected}</p><p className="text-xs text-muted-foreground">Rejected checks</p></CardContent></Card>
          </div>
          <Card className="gap-0 py-0">
            <CardHeader className="border-b border-border/60 py-4"><CardTitle className="text-sm">All check results</CardTitle></CardHeader>
            <div className="divide-y divide-border/50">
              {NOTE_RESULTS.map((result) => (
                <div key={result.label} className="grid grid-cols-[24px_minmax(0,1fr)_150px_100px] items-start gap-3 px-5 py-3">
                  <span className={`mt-0.5 flex size-5 items-center justify-center rounded-full text-white ${result.accepted ? 'bg-emerald-600' : 'bg-red-600'}`}>{result.accepted ? <Check className="size-3" /> : <X className="size-3" />}</span>
                  <div><p className="text-sm font-medium">{result.label}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{result.reason}</p></div>
                  <span className="pt-0.5 text-xs text-muted-foreground">{result.type}</span>
                  <Badge variant={result.accepted ? 'secondary' : 'destructive'} className="justify-center">{result.accepted ? 'Accepted' : 'Rejected'}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
