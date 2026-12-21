export type SortDirection = 'asc' | 'desc';

/** Maps a column key to the comparable value used when sorting by that column. */
export type TableSortAccessors<T> = Record<string, (row: T) => string | number>;

export interface UseTableSortOptions<T> {
  accessors: TableSortAccessors<T>;
  defaultSort?: { key: string; dir: SortDirection };
}

export interface UseTableSortResult<T> {
  sortKey: string | null;
  sortDir: SortDirection;
  toggleSort: (key: string) => void;
  sortRows: (rows: T[]) => T[];
}
