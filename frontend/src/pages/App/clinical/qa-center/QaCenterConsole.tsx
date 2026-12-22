import { useMemo, useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { FilterOption } from '@lumena/ui';
import { useQaCenterTasks, useStaff } from '@/api';
import { PageHeader } from '@/components/ehr/PageHeader';
import { useWorklistConsoleState } from '@/hooks/useWorklistConsoleState';
import { WORKLIST_CONSOLE_SCOPES } from '@/constants/worklist-console-scopes';
import { QA_DOCUMENT_TYPE_LABEL, QA_DOCUMENT_TYPE_VALUES, QA_TASK_STATUS_VALUES } from '@shared/qa-center';
import type { QaCenterTask } from '@/types';
import { QaQueueFilters } from './QaQueueFilters';
import { WorklistConsoleBody } from '../shared/WorklistConsoleBody';
import { WorklistTable } from '../shared/WorklistTable';
import { qaAuditColumns } from './qa-audit-columns';
import { QA_STATUS_LABEL } from './QaStatusIndicator';
import { NewAuditDialog } from './NewAuditDialog';

// Local adaptation of Lumena Health's QA Center list and audit columns.
export function QaCenterConsole() {
  const navigate = useNavigate();
  const { data: tasks = [], isLoading, isError } = useQaCenterTasks();
  const { data: staff = [] } = useStaff({ active: true });
  const { search, setSearch, filterValues, setFilterValues, reset } = useWorklistConsoleState(WORKLIST_CONSOLE_SCOPES.qaCenter);
  const [newAuditOpen, setNewAuditOpen] = useState(false);
  const staffNames = useMemo(() => new Map(staff.map((member) => [member.id, member.displayName])), [staff]);
  const columns = useMemo(() => qaAuditColumns(staffNames), [staffNames]);
  const options: FilterOption[] = useMemo(() => {
    const choices = (field: 'branchName' | 'serviceLine' | 'careTeam' | 'reviewTarget' | 'clinicianName') => [...new Set(tasks.flatMap((task) => task[field] ? [task[field]!] : []))].sort().map((id) => ({ id, label: id }));
    return [
    { id: 'status', label: 'Status', options: QA_TASK_STATUS_VALUES.map((id) => ({ id, label: QA_STATUS_LABEL[id] })) },
    { id: 'documentType', label: 'Artifact type', options: QA_DOCUMENT_TYPE_VALUES.map((id) => ({ id, label: QA_DOCUMENT_TYPE_LABEL[id] })) },
    { id: 'branch', label: 'Branch', options: choices('branchName') },
    { id: 'serviceLine', label: 'Service line', options: choices('serviceLine') },
    { id: 'careTeam', label: 'Care team', options: choices('careTeam') },
    { id: 'reviewTarget', label: 'Review category', options: choices('reviewTarget') },
    { id: 'clinician', label: 'Submitted by', options: choices('clinicianName') },
    { id: 'submittedAt', label: 'Date submitted', type: 'date' },
    { id: 'reviewDue', label: 'Review due date', type: 'date' },
    { id: 'age', label: 'Age (days)', type: 'number' },
    ];
  }, [tasks]);
  const rows = useMemo(() => {
    const matches = (key: string, value: string) => {
      const selected = filterValues[key];
      return !Array.isArray(selected) || selected.length === 0 || selected.includes(value);
    };
    const date = filterValues.submittedAt;
    const age = filterValues.age;
    const dueDate = filterValues.reviewDue;
    const terms = search.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return tasks.filter((task) => {
      if (!matches('status', task.status) || !matches('documentType', task.documentType) || !matches('clinician', task.clinicianName ?? '') || !matches('branch', task.branchName ?? '') || !matches('serviceLine', task.serviceLine ?? '') || !matches('careTeam', task.careTeam ?? '') || !matches('reviewTarget', task.reviewTarget ?? '')) return false;
      const day = task.eventDate.slice(0, 10);
      if (date && 'from' in date && date.from && day < date.from) return false;
      if (date && 'to' in date && date.to && day > date.to) return false;
      const dueDay = task.reviewDueAt?.slice(0, 10);
      if (dueDate && 'from' in dueDate && dueDate.from && (!dueDay || dueDay < dueDate.from)) return false;
      if (dueDate && 'to' in dueDate && dueDate.to && (!dueDay || dueDay > dueDate.to)) return false;
      if (age && 'min' in age && age.min !== undefined && task.ageDays < age.min) return false;
      if (age && 'max' in age && age.max !== undefined && task.ageDays > age.max) return false;
      const text = [task.patientName, task.mrn, task.taskLabel, task.clinicianName].join(' ').toLowerCase();
      return terms.every((term) => text.includes(term));
    });
  }, [tasks, filterValues, search]);
  const openAudit = (task: QaCenterTask) => navigate(`/app/qa/results/${encodeURIComponent(task.id)}`);
  return (
    <div className="flex h-full flex-col">
      <PageHeader title="QA center" icon={ClipboardCheck} />
      <QaQueueFilters search={search} onSearchChange={setSearch} options={options} value={filterValues} onChange={setFilterValues} count={rows.length} onReset={reset} onNewAudit={() => setNewAuditOpen(true)} />
      <WorklistConsoleBody isLoading={isLoading} errorMessage={isError ? 'Could not load the QA center.' : null}>
        <WorklistTable rows={rows} columns={columns} getId={(task) => task.id} onRowClick={openAudit}
          defaultSort={{ key: 'document', dir: 'asc' }} fillHeight size="md" flatPageSize={25}
          emptyMessage={tasks.length ? 'No matching reviews' : 'No reviews yet'}
          emptyDescription={tasks.length ? 'Try changing your search or filters.' : 'Submitted clinical documents and chart audits will appear here.'} />
      </WorklistConsoleBody>
      <NewAuditDialog tasks={tasks} open={newAuditOpen} onOpenChange={setNewAuditOpen} onStarted={openAudit} />
    </div>
  );
}
