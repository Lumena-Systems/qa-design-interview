import { Badge } from '@lumena/ui';
import { QA_DOCUMENT_TYPE_LABEL } from '@shared/qa-center';
import { QaTaskAssigneeMenu } from '@/components/qa/QaTaskAssigneeMenu';
import type { QaCenterTask } from '@/types';
import type { WorklistColumn } from '../shared/WorklistTable';
import { QA_STATUS_LABEL } from './QaStatusIndicator';

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const statusTones = { resubmitted: 'border-amber-500/30 text-amber-700 dark:text-amber-300', pending: 'border-amber-500/30 text-amber-700 dark:text-amber-300', returned: 'border-orange-500/30 text-orange-700 dark:text-orange-300', approved: 'border-green-500/30 text-green-700 dark:text-green-300' };

export function qaAuditColumns(staffNames: Map<string, string>): WorklistColumn<QaCenterTask>[] {
  return [
    { key: 'patientName', label: 'Patient', sortable: true, render: (audit) => <div className="flex flex-col gap-0.5"><span className="text-sm">{audit.patientName.trim()}</span><span className="text-xs text-muted-foreground">{audit.mrn}</span></div> },
    { key: 'document', label: 'Document', sortable: true, getSortValue: (audit) => audit.taskLabel, render: (audit) => <div className="flex flex-col gap-0.5"><span>{audit.taskLabel}</span><span className="text-xs text-muted-foreground">{QA_DOCUMENT_TYPE_LABEL[audit.documentType]}</span></div> },
    { key: 'clinicianName', label: 'Submitted by', sortable: true, render: (audit) => <span className="text-muted-foreground">{audit.clinicianName || '—'}</span> },
    { key: 'auditDate', label: 'Date submitted', sortable: true, getSortValue: (audit) => Date.parse(audit.eventDate), render: (audit) => <span className="whitespace-nowrap text-muted-foreground">{dateFormat.format(new Date(audit.eventDate))}</span> },
    { key: 'ageDays', label: 'Age', sortable: true, getSortValue: (audit) => audit.ageDays, render: (audit) => <span className={audit.ageDays > 7 ? "whitespace-nowrap text-destructive" : "whitespace-nowrap text-muted-foreground"}>{audit.ageDays}d</span> },
    { key: 'reviewDue', label: 'Review due', sortable: true, getSortValue: (audit) => audit.reviewDueAt ? Date.parse(audit.reviewDueAt) : Number.MAX_SAFE_INTEGER, render: (audit) => <span className="whitespace-nowrap text-muted-foreground">{audit.reviewDueAt ? dateFormat.format(new Date(audit.reviewDueAt)) : '—'}</span> },
    { key: 'status', label: 'Status', sortable: true, render: (audit) => <div className="flex flex-col items-start gap-0.5"><Badge variant="outline" className={statusTones[audit.status]}>{QA_STATUS_LABEL[audit.status]}</Badge>{audit.correctionRequest && <span className="text-xs text-muted-foreground">Sent {dateFormat.format(new Date(audit.correctionRequest.returnedAt))}</span>}</div> },
    { key: 'reviewer', label: 'Reviewer', sortable: true, getSortValue: (audit) => staffNames.get(audit.assignedTo ?? '') ?? '', render: (audit) => <div onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}><QaTaskAssigneeMenu taskId={audit.id} assignedTo={audit.assignedTo} /></div> },
    { key: 'branch', label: 'Branch', sortable: true, getSortValue: (audit) => audit.branchName ?? '', render: (audit) => <div className="flex flex-col gap-0.5"><span>{audit.branchName ?? '—'}</span><span className="text-xs text-muted-foreground">{audit.serviceLine}</span></div> },
  ];
}
