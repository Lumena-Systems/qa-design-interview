import { useMemo, useState } from 'react';
import { ChevronRight, ListChecks, Plus, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Input } from '@lumena/ui';
import { useCheckCatalog } from '@/api';
import { PageHeader } from '@/components/ehr/PageHeader';
import { useRegisterBreadcrumb } from '@/hooks/useRegisterBreadcrumb';
import { CreateCheckDialog } from './CreateCheckDialog';

const DEMO_ORG_ID = 'org-1';

export default function CheckCatalogPage() {
  useRegisterBreadcrumb('Checks');
  const { data: rows = [], isLoading } = useCheckCatalog(DEMO_ORG_ID);
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const filtered = useMemo(() => rows.filter((row) => `${row.label} ${row.id}`.toLowerCase().includes(query.trim().toLowerCase())), [query, rows]);
  return <div className="flex h-full flex-col">
    <PageHeader icon={ListChecks} title="Checks" actions={<Button size="sm" onClick={() => setCreateOpen(true)}><Plus className="size-4" />Create check</Button>} />
    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
      <section className="mx-auto max-w-[1400px] overflow-hidden rounded-lg border border-border/60 bg-card">
        <div className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3">
          <div><h2 className="text-sm font-semibold">Check definitions</h2><p className="text-xs text-muted-foreground">{filtered.length} of {rows.length}</p></div>
          <div className="relative w-72"><Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-8" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search checks" /></div>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_100px_20px] items-center gap-4 border-b px-4 py-2 text-xs font-medium text-muted-foreground"><span>Name</span><span>Status</span><span /></div>
        {isLoading ? <p className="p-6 text-sm text-muted-foreground">Loading checks…</p> : <ul className="divide-y divide-border/50">{filtered.map((row) => <li key={row.id}><Link to={`/app/qa/check-catalog/${row.id}`} className="grid grid-cols-[minmax(0,1fr)_100px_20px] items-center gap-4 px-4 py-3 hover:bg-muted/30"><div className="min-w-0"><p className="text-sm font-medium">{row.label}</p><p className="mt-0.5 truncate text-xs text-muted-foreground">{String(row.params.rubric ?? '')}</p></div><Badge variant="outline" className={row.enabled ? '' : 'text-destructive'}>{row.enabled ? 'On' : 'Off'}</Badge><ChevronRight className="size-4 text-muted-foreground" /></Link></li>)}</ul>}
        {!isLoading && filtered.length === 0 && <p className="p-6 text-sm text-muted-foreground">No matching checks.</p>}
      </section>
    </div>
    <CreateCheckDialog open={createOpen} onOpenChange={setCreateOpen} />
  </div>;
}
