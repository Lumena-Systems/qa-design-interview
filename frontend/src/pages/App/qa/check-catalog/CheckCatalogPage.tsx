import { useMemo, useState } from 'react';

import { ChevronRight, ListChecks, Plus, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button, Input, cn } from '@lumena/ui';
import { CHECK_RUNNER_TYPE_VALUES, type CheckRunnerType } from '@shared/qa-check-catalog';

import { useCheckCatalog } from '@/api';
import { PageHeader } from '@/components/ehr/PageHeader';
import { useRegisterBreadcrumb } from '@/hooks/useRegisterBreadcrumb';

import { enforcementDisplay, enforcementState } from './check-catalog-format';
import { CHECK_TYPE_META } from './check-type-config';
import { CreateCheckDialog } from './CreateCheckDialog';

const DEMO_ORG_ID = 'org-1';

export default function CheckCatalogPage() {
  useRegisterBreadcrumb('Checks');
  const { data: rows = [], isLoading } = useCheckCatalog(DEMO_ORG_ID);
  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState<CheckRunnerType | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const counts = useMemo(() => Object.fromEntries(CHECK_RUNNER_TYPE_VALUES.map((type) => [type, rows.filter((row) => row.runnerType === type).length])) as Record<CheckRunnerType, number>, [rows]);
  const filtered = useMemo(() => rows.filter((row) => (!selectedType || row.runnerType === selectedType) && (!query.trim() || `${row.label} ${row.id}`.toLowerCase().includes(query.trim().toLowerCase()))), [query, rows, selectedType]);

  return <div className="flex h-full flex-col">
    <PageHeader icon={ListChecks} title="Checks" subtitle="Create and govern automated QA checks." actions={<Button size="sm" onClick={() => setCreateOpen(true)}><Plus className="size-4" />Create check</Button>} />
    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6"><div className="mx-auto flex max-w-[1400px] flex-col gap-5">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">{CHECK_RUNNER_TYPE_VALUES.map((type) => <button key={type} type="button" onClick={() => setSelectedType(selectedType === type ? null : type)} className={cn('rounded-lg border p-3 text-left hover:bg-muted/30', selectedType === type ? 'border-primary bg-primary/5' : 'border-border/60')}><div className="flex justify-between gap-2"><span className="text-sm font-semibold">{CHECK_TYPE_META[type].label}</span><span className="text-xs tabular-nums text-muted-foreground">{counts[type]}</span></div><p className="mt-1 text-[11px] leading-4 text-muted-foreground">{CHECK_TYPE_META[type].description}</p></button>)}</div>
      <section className="overflow-hidden rounded-lg border border-border/60 bg-card"><div className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3"><div><h2 className="text-sm font-semibold">Check definitions</h2><p className="text-xs text-muted-foreground">{filtered.length} of {rows.length}</p></div><div className="relative w-72"><Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-8" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search checks" /></div></div>
        {isLoading ? <p className="p-6 text-sm text-muted-foreground">Loading checks…</p> : <ul className="divide-y divide-border/50">{filtered.map((row) => { const enforcement = enforcementDisplay(enforcementState(row)); return <li key={row.id}><Link to={`/app/qa/check-catalog/${row.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-muted/30"><span className={cn('size-2 rounded-full', enforcement.dotClass)} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{row.label}</p><p className="text-[11px] text-muted-foreground">{CHECK_TYPE_META[row.runnerType].label} · {row.layer} · {row.source}</p></div><span className="text-xs text-muted-foreground">{enforcement.label}</span><ChevronRight className="size-4 text-muted-foreground" /></Link></li>; })}</ul>}
      </section>
    </div></div>
    <CreateCheckDialog open={createOpen} onOpenChange={setCreateOpen} initialType={selectedType ?? 'presence'} />
  </div>;
}
