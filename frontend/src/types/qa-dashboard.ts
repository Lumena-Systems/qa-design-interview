import type { NeedsAttentionItem } from '@shared/qa-dashboard';

export type LaneFilter = NeedsAttentionItem['lane'] | null;
export interface NeedsAttentionRowProps {
  item: NeedsAttentionItem;
  onRowClick: ((patientId: string) => void) | null;
}
