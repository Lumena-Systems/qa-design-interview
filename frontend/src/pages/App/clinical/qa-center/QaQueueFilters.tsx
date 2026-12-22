import { useState } from 'react';
import { ListFilter, Plus, RotateCcw, Search } from 'lucide-react';
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, type FilterOption, type FilterValues } from '@lumena/ui';

interface Props {
  search: string;
  onSearchChange: (search: string) => void;
  options: FilterOption[];
  value: FilterValues;
  onChange: (value: FilterValues) => void;
  count: number;
  onReset: () => void;
  onNewAudit: () => void;
}

export function QaQueueFilters({ search, onSearchChange, options, value, onChange, count, onReset, onNewAudit }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<FilterValues>({});
  const activeCount = Object.keys(value).length;

  function openFilters() {
    setDraft(structuredClone(value));
    setOpen(true);
  }

  function setFilter(key: string, next: FilterValues[string] | undefined) {
    setDraft((current) => {
      const updated = { ...current };
      if (next === undefined) delete updated[key];
      else updated[key] = next;
      return updated;
    });
  }

  function setRange(key: string, field: string, raw: string, numeric = false) {
    const range = draft[key];
    const current = range && !Array.isArray(range) ? { ...range } : {};
    if (raw) Object.assign(current, { [field]: numeric ? Number(raw) : raw });
    else delete (current as Record<string, unknown>)[field];
    setFilter(key, Object.keys(current).length ? current : undefined);
  }

  return <>
    <div className="flex flex-wrap items-center gap-2 px-6 pb-3 pt-3">
      <div className="relative w-64">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input className="h-8 pl-8 text-xs" value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search QA…" aria-label="Search QA" />
      </div>
      <Button size="sm" onClick={openFilters}><ListFilter className="size-4" />Filters{activeCount ? ` (${activeCount})` : ''}</Button>
      <Button size="sm" onClick={onReset} disabled={!search && !activeCount}><RotateCcw className="size-3.5" />Reset</Button>
      <span className="text-sm text-muted-foreground">{count} {count === 1 ? 'review' : 'reviews'}</span>
      <Button size="sm" className="ml-auto" onClick={onNewAudit}><Plus className="size-4" />New audit</Button>
    </div>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[850px] max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Filters</DialogTitle><DialogDescription className="sr-only">Choose which reviews to display.</DialogDescription></DialogHeader>
        <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-3">
          {options.map((option) => {
            const selected = draft[option.id];
            if (option.type === 'date' || option.type === 'number') {
              const numeric = option.type === 'number';
              const range = selected && !Array.isArray(selected) ? selected as Record<string, string | number | undefined> : {};
              const bounds = numeric ? ['min', 'max'] : ['from', 'to'];
              return <fieldset key={option.id} className="min-w-0 space-y-2 rounded-md border px-3 pb-3 pt-1">
                <legend className="px-1 text-sm">{option.label}</legend>
                {bounds.map((bound) => <label key={bound} className="block space-y-1 text-xs"><span className="capitalize">{bound}</span><Input aria-label={`${option.label} ${bound}`} type={numeric ? 'number' : 'date'} min={numeric ? 0 : undefined} value={range[bound] ?? ''} onChange={(event) => setRange(option.id, bound, event.target.value, numeric)} /></label>)}
              </fieldset>;
            }
            return <div key={option.id} className="flex min-w-0 flex-col gap-2 text-sm"><label htmlFor={`qa-filter-${option.id}`}>{option.label}</label>
              <select id={`qa-filter-${option.id}`} className="h-9 rounded-sm border border-input bg-background px-2 text-sm" value={Array.isArray(selected) ? selected[0] ?? '' : ''} onChange={(event) => setFilter(option.id, event.target.value ? [event.target.value] : undefined)}>
                <option value="">All</option>
                {option.options?.map((choice) => <option key={choice.id} value={choice.id}>{choice.label}</option>)}
              </select>
            </div>;
          })}
        </div>
        <DialogFooter>
          <Button onClick={() => setDraft({})}>Reset filters</Button><Button onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => { onChange(draft); setOpen(false); }}>Apply filters</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
