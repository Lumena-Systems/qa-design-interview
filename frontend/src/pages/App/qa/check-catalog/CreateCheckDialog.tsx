import { useState } from 'react';
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Label, Textarea } from '@lumena/ui';
import { useCreateCustomCheck } from '@/api';
import type { CreateCheckDialogProps } from '@/types';
import { CheckToggle } from './CheckToggle';

const DEMO_ORG_ID = 'org-1';

export function CreateCheckDialog({ open, onOpenChange }: CreateCheckDialogProps) {
  const createCheck = useCreateCustomCheck(DEMO_ORG_ID);
  const [label, setLabel] = useState('');
  const [prompt, setPrompt] = useState('');
  const [enabled, setEnabled] = useState(true);
  function close() {
    setLabel(''); setPrompt(''); setEnabled(true); createCheck.reset(); onOpenChange(false);
  }
  function submit() {
    createCheck.mutate({ label: label.trim(), instrumentItem: null, layer: 'compliance', runnerType: 'llm_rubric', params: { rubric: prompt.trim(), rubricVersion: 1, scale: 'binary' }, appliesWhen: null, rail: 'clinical', severity: 'mid', gatePolicy: 'advisory', kinds: [], reason: 'Created check', enabled }, { onSuccess: close });
  }
  return <Dialog open={open} onOpenChange={(next) => next ? onOpenChange(true) : close()}>
    <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[620px]">
      <DialogHeader><DialogTitle>Create check</DialogTitle><DialogDescription>Define a check the AI will run against a patient record.</DialogDescription></DialogHeader>
      <div className="space-y-4">
        <div className="space-y-1.5"><Label htmlFor="check-name">Name</Label><Input id="check-name" value={label} onChange={(event) => setLabel(event.target.value)} placeholder="e.g. CTI present" /></div>
        <div className="space-y-1.5"><Label htmlFor="new-check-prompt">Prompt</Label><Textarea id="new-check-prompt" className="min-h-36" value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Describe what the AI should look for and how it should decide." /></div>
        <div className="border-y py-3"><CheckToggle enabled={enabled} onChange={setEnabled} /></div>
        {createCheck.isError && <p role="alert" className="text-sm text-destructive">{createCheck.error.message}</p>}
      </div>
      <DialogFooter><Button variant="outline" onClick={close}>Cancel</Button><Button onClick={submit} disabled={!label.trim() || !prompt.trim() || createCheck.isPending}>Create check</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
