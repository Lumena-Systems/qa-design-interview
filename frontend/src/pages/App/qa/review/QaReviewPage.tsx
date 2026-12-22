import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, ClipboardCheck, MessageSquare, ShieldAlert, UserRound } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Badge, Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Textarea, cn } from '@lumena/ui';
import { useQaCenterTasks, useSubmitQaReview } from '@/api';
import { PageHeader } from '@/components/ehr/PageHeader';
import { QaTaskAssigneeMenu } from '@/components/qa/QaTaskAssigneeMenu';
import { reviewDocument } from '@/mock/qa-review-fixtures';
import type { QaCenterTask, QaChangeRequestDraft } from '@/types/qa-center';
import { QA_STATUS_LABEL } from '../../clinical/qa-center/QaStatusIndicator';

interface ReviewDraft {
  requests: QaChangeRequestDraft[];
  dismissed: string[];
  message: string;
}

const reviewDrafts = new Map<string, ReviewDraft>();

export function QaReviewPage() {
  const { auditId } = useParams();
  const { data: tasks, isLoading, isError } = useQaCenterTasks();
  const task = tasks?.find((item) => item.id === auditId || item.resourceId === auditId);
  if (task) return <ReviewWorkspace key={task.id} task={task} />;
  return <div className="p-6"><Link to="/app/qa/results" className="text-sm text-muted-foreground hover:text-foreground">← QA center</Link><p className="mt-5 text-sm">{isLoading ? 'Loading review…' : isError ? 'Could not load review.' : 'Review not found.'}</p></div>;
}

function ReviewWorkspace({ task }: { task: QaCenterTask }) {
  const navigate = useNavigate();
  const submit = useSubmitQaReview();
  const document = reviewDocument(task);
  const savedDraft = reviewDrafts.get(task.id);
  const editable = task.status === 'pending' || task.status === 'resubmitted';
  const initialRequests = savedDraft?.requests ?? task.draftChangeRequests ?? [];
  const [source, setSource] = useState<'ai' | 'human'>(task.status === 'resubmitted' || task.status === 'returned' || initialRequests.length > 0 ? 'human' : 'ai');
  const [filter, setFilter] = useState<'all' | 'open' | 'passed' | 'resolved'>(editable ? 'open' : 'all');
  const [dismissed, setDismissed] = useState<string[]>(savedDraft?.dismissed ?? task.resolvedFindingIds ?? (task.status === 'approved' ? document.findings.filter((finding) => !finding.passed).map((finding) => finding.id) : []));
  const [requests, setRequests] = useState<QaChangeRequestDraft[]>(initialRequests);
  const [draft, setDraft] = useState(savedDraft?.message ?? '');
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [decision, setDecision] = useState<'approved' | 'returned'>('approved');
  const [reason, setReason] = useState('');
  const resolved = [...new Set([...dismissed, ...requests.flatMap((request) => request.findingId ? [request.findingId] : [])])];
  const correction = task.correctionRequest;
  useEffect(() => {
    if (editable) reviewDrafts.set(task.id, { requests, dismissed, message: draft });
  }, [task.id, editable, requests, dismissed, draft]);
  const openFindings = document.findings.filter((finding) => !finding.passed && !resolved.includes(finding.id));
  const counts = { all: document.findings.length, open: openFindings.length, passed: document.findings.filter((finding) => finding.passed).length, resolved: resolved.length };
  const filtered = document.findings.filter((finding) => filter === 'all' || (filter === 'open' && !finding.passed && !resolved.includes(finding.id)) || (filter === 'passed' && finding.passed) || (filter === 'resolved' && resolved.includes(finding.id)));
  function addRequest(text: string, findingId?: string) {
    if (!text.trim()) return;
    const request = { id: crypto.randomUUID(), findingId, message: text.trim() };
    setRequests((current) => [...current, request]);
    setDraft('');
    setSource('human');
  }
  function submitDecision() {
    submit.mutate({
      taskId: task.id,
      status: decision,
      reason: reason.trim(),
      changeRequests: requests.map((request) => request.message),
      resolvedFindingIds: decision === 'approved' ? [...new Set([...resolved, ...openFindings.map((finding) => finding.id)])] : resolved,
    }, { onSuccess: () => { reviewDrafts.delete(task.id); navigate('/app/qa/results'); } });
  }
  return <div className="flex h-full flex-col">
    <PageHeader icon={ClipboardCheck} leading={<Link to="/app/qa/results" aria-label="Back to QA center" className="rounded-md p-1.5 hover:bg-muted"><ArrowLeft className="size-4" /></Link>}
      title={task.patientName} subtitle={`${task.taskLabel} · ${task.mrn ?? ''}`} actions={<><QaTaskAssigneeMenu taskId={task.id} assignedTo={task.assignedTo} prominent />{editable && <Button size="sm" onClick={() => { setDecision(requests.length ? 'returned' : 'approved'); setDecisionOpen(true); }}>Submit review</Button>}</>} />
    <div className="flex items-center justify-between gap-3 border-y px-5 py-2 text-sm"><div className="flex items-center gap-3"><Badge variant="secondary">{QA_STATUS_LABEL[task.status]}</Badge><span className="text-xs text-muted-foreground">{task.branchName} · {task.serviceLine}</span><span className="text-xs text-muted-foreground">{task.reviewTarget}</span></div><span className="text-xs text-muted-foreground">Submitted {new Date(task.eventDate).toLocaleDateString('en-US')}</span>{task.reviewDueAt && <span className="text-xs text-muted-foreground">Due {new Date(task.reviewDueAt).toLocaleDateString('en-US')}</span>}</div>
    {task.status === 'returned' && <div className="flex flex-wrap items-center gap-3 border-b px-5 py-3 text-sm"><strong>Returned to clinician</strong>{correction ? <><span className="text-muted-foreground">Sent {new Date(correction.returnedAt).toLocaleDateString('en-US')}</span><span className="text-muted-foreground">Response requested by {new Date(correction.responseDueAt).toLocaleDateString('en-US')}</span></> : <p className="whitespace-pre-wrap">{task.returnReason}</p>}</div>}
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <div className="min-w-0 flex-1 overflow-y-auto bg-muted/30 px-6 py-5">
        <article className="mx-auto max-w-3xl space-y-4">
          {document.sections.map((section) => <section key={section.title} className="rounded-lg border bg-card"><h2 className="border-b px-5 py-3 text-sm font-semibold">{section.title}</h2><dl className="divide-y">{section.fields.map((field) => <div key={field.label} className="grid gap-1 px-5 py-3 text-sm sm:grid-cols-[minmax(120px,1fr)_2fr]"><dt className="text-muted-foreground">{field.label}</dt><dd>{field.value}</dd></div>)}</dl></section>)}
        </article>
      </div>
      <aside className="flex w-[370px] shrink-0 flex-col border-l bg-background xl:w-[400px]" aria-label="Quality assurance findings">
        <div className="flex items-center gap-2 px-4 pb-2 pt-4"><ShieldAlert className="size-4" /><h2 className="text-sm font-semibold">Quality assurance</h2></div>
        <div className="flex border-b px-3">{([{ id: 'human', label: 'Reviewer', icon: UserRound, count: requests.length + (task.previousReview ? 1 : 0) + (correction ? Math.max(1, correction.messages.length) : 0) }, { id: 'ai', label: 'AI', icon: ShieldAlert, count: counts.open }] as const).map(({id, label, icon: Icon, count}) => <button key={id} type="button" onClick={() => setSource(id)} className={cn('flex flex-1 items-center justify-center gap-2 border-b-2 px-2 py-2 text-sm', source === id ? 'border-primary font-medium' : 'border-transparent text-muted-foreground')}><Icon className="size-4" />{label}{count > 0 && <Badge variant="secondary">{count}</Badge>}</button>)}</div>
        {source === 'ai' ? <>
          <div className="flex flex-wrap gap-1 border-b px-3 py-2">{(['all','open','passed','resolved'] as const).map((value) => <button key={value} onClick={() => setFilter(value)} className={cn('rounded px-2 py-1 text-xs capitalize', filter === value ? 'bg-muted font-semibold' : 'text-muted-foreground hover:bg-muted')}>{value} {counts[value]}</button>)}</div>
          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {filtered.map((finding) => { const done = finding.passed || resolved.includes(finding.id); return <section key={finding.id} className="space-y-2 rounded-lg border p-3"><div className="flex items-start gap-2">{done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" /> : <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />}<h3 className="text-sm font-medium">{finding.title}</h3>{finding.severity && !done && <span className="ml-auto shrink-0 text-xs font-medium text-destructive">{finding.severity}</span>}</div><p className="text-sm leading-relaxed text-muted-foreground">{finding.evidence}</p>{editable && !done && <div className="flex flex-wrap gap-2 pt-1"><Button size="sm" onClick={() => setDismissed((items) => [...items, finding.id])}>Dismiss</Button><Button size="sm" onClick={() => addRequest(finding.evidence, finding.id)}>Request change</Button></div>}</section>; })}
            {!filtered.length && <p className="p-3 text-sm text-muted-foreground">No {filter === 'all' ? '' : `${filter} `}findings.</p>}
          </div>
        </> : <div className="flex-1 space-y-3 overflow-y-auto p-3">
          {requests.map((request) => <section key={request.id} className="rounded-lg border p-3"><div className="flex items-center gap-2 text-sm font-medium"><MessageSquare className="size-4" />Change request</div><p className="mt-2 text-sm">{request.message}</p>{editable && <Button size="sm" variant="ghost" onClick={() => setRequests((items) => items.filter((item) => item.id !== request.id))}>Remove</Button>}</section>)}
          {correction && <>
            <section className="space-y-2 rounded-lg border p-3 text-sm"><h3 className="font-medium">Correction request</h3><div className="grid gap-1 text-xs text-muted-foreground"><span>Sent by {correction.sentBy}</span><span>Sent to {correction.sentTo}</span><span>Sent {new Date(correction.returnedAt).toLocaleDateString('en-US')}</span><span>Response requested by {new Date(correction.responseDueAt).toLocaleDateString('en-US')}</span></div>{correction.summary && <p>{correction.summary}</p>}</section>
            {correction.messages.map((message, index) => <section key={`${index}-${message}`} className="rounded-lg border p-3 text-sm"><div className="flex items-center gap-2 font-medium"><MessageSquare className="size-4" />Change request</div><p className="mt-2">{message}</p></section>)}
          </>}
          {task.previousReview && <section className="space-y-2 rounded-lg border p-3 text-sm"><div className="flex items-center gap-2 font-medium"><MessageSquare className="size-4" />Previous change request</div><p className="text-xs text-muted-foreground">Returned {new Date(task.previousReview.returnedAt).toLocaleDateString('en-US')}</p><p>{task.previousReview.request}</p><p className="font-medium">Clinician response</p><p>{task.previousReview.response}</p></section>}
          {task.returnReason && !correction && <section className="rounded-lg border p-3 text-sm whitespace-pre-wrap">{task.returnReason}</section>}
          {!requests.length && !task.returnReason && !task.previousReview && !correction && <p className="p-2 text-sm text-muted-foreground">No reviewer findings.</p>}
          {editable && <div className="space-y-2"><Textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Describe the change needed…" /><Button size="sm" disabled={!draft.trim()} onClick={() => addRequest(draft)}>Add finding</Button></div>}
        </div>}
      </aside>
    </div>
    <Dialog open={decisionOpen} onOpenChange={setDecisionOpen}>
      <DialogContent><DialogHeader><DialogTitle>Submit review</DialogTitle><DialogDescription>Choose the outcome for this document.</DialogDescription></DialogHeader>
        <div className="space-y-2">{(['approved', 'returned'] as const).map((value) => <label key={value} className="flex cursor-pointer items-center gap-3 rounded-md border p-3 text-sm"><input type="radio" name="outcome" checked={decision === value} disabled={value === 'approved' && requests.length > 0} onChange={() => setDecision(value)} />{value === 'approved' ? 'Approve document' : 'Return to clinician'}</label>)}</div>
        {decision === 'returned' && <Textarea value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Reason for returning the document…" />}
        {decision === 'returned' && requests.length > 0 && <p className="text-sm text-muted-foreground">{requests.length} change {requests.length === 1 ? 'request' : 'requests'} will be sent with the review.</p>}
        {submit.isError && <p role="alert" className="text-sm text-destructive">Could not submit review. Please try again.</p>}
        <DialogFooter><Button variant="outline" onClick={() => setDecisionOpen(false)}>Cancel</Button><Button disabled={submit.isPending || (decision === 'returned' && !reason.trim() && requests.length === 0)} onClick={submitDecision}>Submit review</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </div>;
}
