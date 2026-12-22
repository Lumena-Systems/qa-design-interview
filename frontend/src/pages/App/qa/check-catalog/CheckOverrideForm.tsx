import { useState } from 'react';
import { Button, Label, Textarea } from '@lumena/ui';
import { useUpsertCheckOverride } from '@/api';
import type { EffectiveCheckRow } from '@shared/qa-check-catalog';
import { CheckToggle } from './CheckToggle';

export function CheckOverrideForm({ orgId, row }: { orgId: string; row: EffectiveCheckRow }) {
  const upsert = useUpsertCheckOverride(orgId);
  const [prompt, setPrompt] = useState(String(row.params.rubric ?? ''));
  const [enabled, setEnabled] = useState(row.enabled);
  return (
    <form className="flex flex-col gap-5" onSubmit={(event) => {
      event.preventDefault();
      upsert.mutate({ id: row.id, body: { enabled, paramsOverride: { ...row.params, rubric: prompt.trim() } } });
    }}>
      <div className="flex flex-col gap-2"><Label htmlFor="check-prompt">Prompt</Label><Textarea id="check-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} className="min-h-40" /></div>
      <div className="border-y py-4"><CheckToggle enabled={enabled} onChange={setEnabled} /></div>
      {upsert.isError && <p role="alert" className="text-sm text-destructive">Could not save the check. Try again.</p>}
      {upsert.isSuccess && <p role="status" className="text-sm text-muted-foreground">Saved.</p>}
      <div className="flex justify-end"><Button type="submit" disabled={!prompt.trim() || upsert.isPending} loading={upsert.isPending}>Save</Button></div>
    </form>
  );
}
