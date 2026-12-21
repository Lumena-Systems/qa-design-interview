import { Link } from 'react-router-dom';

import { Card, CardContent, cn } from '@lumena/ui';

import type { StatTile, StatTileCardProps } from '@/types';

const STAT_TONE_CLASSES: Record<StatTile['tone'], string> = {
  blue: 'bg-[#f0f9ff] text-[#0284c7] dark:bg-[#0ea5e9]/15 dark:text-[#7dd3fc]',
  amber: 'bg-[#fffbeb] text-[#d97706] dark:bg-[#f59e0b]/15 dark:text-[#fcd34d]',
  red: 'bg-[#fff1f2] text-[#e11d48] dark:bg-[#f43f5e]/15 dark:text-[#fda4af]',
  emerald: 'bg-[#ecfdf5] text-[#059669] dark:bg-[#10b981]/15 dark:text-[#6ee7b7]',
};

/**
 * Tile rendered for each KPI in a dashboard hero strip.
 * Wraps in a Link when `tile.to` is provided so the whole card is clickable;
 * wraps in a button when `tile.onClick` is provided instead.
 */
export function StatTileCard({ tile }: StatTileCardProps) {
  const inner = (
    <Card className="h-full gap-2 py-4 transition-colors hover:border-accent/60">
      <CardContent className="flex items-start gap-3">
        <span
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg',
            STAT_TONE_CLASSES[tile.tone],
          )}
          aria-hidden
        >
          {tile.icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground">{tile.label}</p>
          <p className="text-2xl font-semibold tabular-nums leading-tight text-foreground">
            {tile.value}
          </p>
          {tile.delta && (
            <p className="mt-0.5 text-[11px] text-muted-foreground">{tile.delta}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
  if (tile.to) {
    return (
      <Link
        to={tile.to}
        state={tile.state}
        className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {inner}
      </Link>
    );
  }
  if (tile.onClick) {
    return (
      <button
        type="button"
        onClick={tile.onClick}
        className="w-full rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {inner}
      </button>
    );
  }
  return inner;
}
