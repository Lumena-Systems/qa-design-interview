import { useEffect, useState } from 'react';

import {
  Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader,
  DialogTitle, Input, Label, Select, SelectContent, SelectItem, SelectTrigger,
  SelectValue, Textarea,
} from '@lumena/ui';
import { CHECK_RUNNER_TYPE_VALUES, type CheckRunnerType } from '@shared/qa-check-catalog';

import { useCreateCustomCheck } from '@/api';
import type { CreateCheckDialogProps } from '@/types';

import { CHECK_TYPE_META, DEFAULT_CHECK_PARAMS } from './check-type-config';

const DEMO_ORG_ID = 'org-1';

export function CreateCheckDialog({ open, onOpenChange, initialType = 'presence' }: CreateCheckDialogProps) {
  const createCheck = useCreateCustomCheck(DEMO_ORG_ID);
  const [label, setLabel] = useState('');
  const [runnerType, setRunnerType] = useState<CheckRunnerType>(initialType);
  const [paramsText, setParamsText] = useState(JSON.stringify(DEFAULT_CHECK_PARAMS[initialType], null, 2));
  const [reason, setReason] = useState('Created for agency QA policy.');
  const [jsonError, setJsonError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setRunnerType(initialType);
    setParamsText(JSON.stringify(DEFAULT_CHECK_PARAMS[initialType], null, 2));
    setJsonError(null);
  }, [initialType, open]);

  function changeType(next: string) {
    const type = next as CheckRunnerType;
    setRunnerType(type);
    setParamsText(JSON.stringify(DEFAULT_CHECK_PARAMS[type], null, 2));
    setJsonError(null);
  }

  function submit() {
    let params: Record<string, unknown>;
    try {
      params = JSON.parse(paramsText) as Record<string, unknown>;
      setJsonError(null);
    } catch {
      setJsonError('Configuration must be valid JSON.');
      return;
    }
    createCheck.mutate({
      label: label.trim(), instrumentItem: null, layer: 'compliance', runnerType,
      params, appliesWhen: null, rail: 'clinical', severity: 'mid',
      gatePolicy: 'advisory', kinds: [], reason: reason.trim(),
    }, {
      onSuccess: () => {
        setLabel('');
        onOpenChange(false);
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[620px]">
        <DialogHeader>
          <DialogTitle>Create check</DialogTitle>
          <DialogDescription>Create a persisted QA check using one of eight assessment strategies.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="check-name">Name</Label><Input id="check-name" value={label} onChange={(event) => setLabel(event.target.value)} placeholder="e.g. Visit note signed within 48 hours" /></div>
          <div className="space-y-1.5"><Label>Check type</Label><Select value={runnerType} onValueChange={changeType}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{CHECK_RUNNER_TYPE_VALUES.map((type) => <SelectItem key={type} value={type}>{CHECK_TYPE_META[type].label}</SelectItem>)}</SelectContent></Select><p className="text-xs text-muted-foreground">{CHECK_TYPE_META[runnerType].description}</p></div>
          <div className="space-y-1.5"><Label htmlFor="check-params">Type configuration</Label><Textarea id="check-params" className="min-h-44 font-mono text-xs" value={paramsText} onChange={(event) => setParamsText(event.target.value)} />{jsonError && <p className="text-xs text-destructive">{jsonError}</p>}</div>
          <div className="space-y-1.5"><Label htmlFor="check-reason">Governance reason</Label><Input id="check-reason" value={reason} onChange={(event) => setReason(event.target.value)} /></div>
          {createCheck.isError && <p className="text-xs text-destructive">{createCheck.error.message}</p>}
        </div>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={submit} disabled={!label.trim() || reason.trim().length < 4 || createCheck.isPending}>{createCheck.isPending ? 'Creating…' : 'Create check'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
