import { Check, Rows3, X } from 'lucide-react';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  cn,
} from '@lumena/ui';

import type { WorklistGroupDef } from './WorklistTable';

export interface WorklistGroupBySelectProps<T> {
  /** Same group definitions handed to {@link WorklistTable}. */
  groups: WorklistGroupDef<T>[];
  /** Active grouping key, or `null` when ungrouped. */
  value: string | null;
  onChange: (key: string | null) => void;
}

/** Tinted "active" treatment shared by the trigger and its clear button. */
const ACTIVE_CHIP_CLASS =
  'border-primary/25 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary';

/**
 * Compact "Group by" dropdown for worklist consoles. Drop it into a
 * {@link WorklistFiltersBar} `trailing` slot and feed the same `groups` array to
 * the {@link WorklistTable} so the selector and the rendered sections stay in sync.
 * When a grouping is active the control renders as a split chip: the dropdown
 * trigger shows the dimension and an adjoining × clears it in one click.
 */
export function WorklistGroupBySelect<T>({
  groups,
  value,
  onChange,
}: WorklistGroupBySelectProps<T>) {
  if (groups.length === 0) return null;
  const active = groups.find((g) => g.key === value) ?? null;

  return (
    <div className="flex items-center">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className={cn('h-8 gap-1.5 text-xs', active && cn('rounded-r-none', ACTIVE_CHIP_CLASS))}
          >
            <Rows3 className="size-3.5" />
            {active ? (
              <>
                Group: <span className="font-medium">{active.label}</span>
              </>
            ) : (
              'Group'
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuItem
            onSelect={() => onChange(null)}
            className={cn('text-xs', value === null && 'bg-accent/60 font-medium')}
          >
            {value === null ? (
              <Check className="mr-2 size-3.5 shrink-0" />
            ) : (
              <span className="mr-2 size-3.5 shrink-0" />
            )}
            None
          </DropdownMenuItem>
          {groups.map((g) => (
            <DropdownMenuItem
              key={g.key}
              onSelect={() => onChange(g.key)}
              className={cn('text-xs', value === g.key && 'bg-accent/60 font-medium')}
            >
              {value === g.key ? (
                <Check className="mr-2 size-3.5 shrink-0" />
              ) : (
                <span className="mr-2 size-3.5 shrink-0" />
              )}
              {g.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {active && (
        <Button
          variant="outline"
          size="sm"
          aria-label="Clear grouping"
          title="Clear grouping"
          onClick={() => onChange(null)}
          className={cn('h-8 rounded-l-none border-l-0 px-2', ACTIVE_CHIP_CLASS)}
        >
          <X className="size-3.5" />
        </Button>
      )}
    </div>
  );
}
