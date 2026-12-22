import { useState } from 'react';
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input } from '@lumena/ui';
import { useCreateQaAudit } from '@/api';
import type { QaCenterTask } from '@/types';

interface Props {
  tasks: QaCenterTask[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStarted: (task: QaCenterTask) => void;
}

export function NewAuditDialog({ tasks, open, onOpenChange, onStarted }: Props) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState('');
  const create = useCreateQaAudit();
  const patients = [...new Map(tasks.map((task) => [task.referralId, task])).values()]
    .sort((a, b) => a.patientName.localeCompare(b.patientName));
  const visible = patients.filter((patient) => `${patient.patientName} ${patient.mrn}`.toLowerCase().includes(search.toLowerCase().trim()));
  function changeOpen(next: boolean) {
    if (!next) { setSearch(''); setSelected(''); create.reset(); }
    onOpenChange(next);
  }
  return <Dialog open={open} onOpenChange={changeOpen}>
    <DialogContent>
      <DialogHeader><DialogTitle>New audit</DialogTitle><DialogDescription>Select the patient whose chart you want to audit.</DialogDescription></DialogHeader>
      <Input value={search} placeholder="Search patients…" onChange={(event) => setSearch(event.target.value)} />
      <div className="max-h-64 overflow-y-auto rounded-md border" aria-label="Patients">
        {visible.map((patient) => <button key={patient.referralId} type="button" aria-pressed={selected === patient.referralId} onClick={() => setSelected(patient.referralId)} className="flex w-full items-center justify-between gap-3 border-b px-3 py-2 text-left text-sm hover:bg-muted aria-pressed:bg-accent/30"><span>{patient.patientName}</span><span className="text-xs text-muted-foreground">{patient.mrn}</span></button>)}
        {!visible.length && <p className="p-3 text-sm text-muted-foreground">No matching patients.</p>}
      </div>
      {create.isError && <p role="alert" className="text-sm text-destructive">Could not start the audit. Please try again.</p>}
      <DialogFooter><Button variant="outline" onClick={() => changeOpen(false)}>Cancel</Button><Button disabled={!selected || create.isPending} onClick={() => create.mutate(selected, { onSuccess: (task) => { changeOpen(false); onStarted(task); } })}>Start audit</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
