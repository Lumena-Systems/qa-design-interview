import type { ReactNode } from 'react';

/**
 * Icon-chip colour band for a stat tile — `red` for blocking work, `amber`
 * for due-soon, `blue` for informational, `emerald` for healthy/zero counts.
 */
export type StatTileTone = 'blue' | 'amber' | 'red' | 'emerald';

/**
 * A single statistic tile in a dashboard hero strip.
 *
 * The tile renders a label, a primary value, an icon, and an optional
 * comparison line.
 */
export interface StatTile {
  label: string;
  value: ReactNode;
  delta?: string;
  /** Link target; omit for non-navigating tiles. */
  to?: string;
  /** Router state for breadcrumb trails; forwarded to the Link when `to` is set. */
  state?: unknown;
  /** Click handler for tiles that act in place (e.g. filter a list). */
  onClick?: () => void;
  tone: StatTileTone;
  icon: ReactNode;
}

export interface StatTileCardProps {
  tile: StatTile;
}
