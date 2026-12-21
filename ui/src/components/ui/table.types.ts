import type { ComponentProps, Ref } from 'react';

/** Sticky header row — used by {@link TableHeader} when `sticky` is set. */
export const TABLE_STICKY_HEADER_CLASS =
  'relative z-20 isolate [&_th]:sticky [&_th]:top-0 [&_th]:z-20 [&_th]:bg-card [&_th]:shadow-[0_1px_0_0_var(--border)]';

/** `border-collapse: separate` keeps body rows from painting over sticky headers. */
export const TABLE_BORDER_SEPARATE_CLASS = 'border-separate border-spacing-0';

export interface TableProps extends ComponentProps<'table'> {
  containerClassName?: string;
  containerRef?: Ref<HTMLDivElement>;
}

export interface TableHeaderProps extends ComponentProps<'thead'> {
  /** Pin header cells inside a vertical scroll container. */
  sticky?: boolean;
}
