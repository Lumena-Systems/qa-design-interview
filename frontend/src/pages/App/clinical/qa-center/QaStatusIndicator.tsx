import type { ReactNode } from 'react';

import { StatusGlyph, type StatusGlyphVariant } from '@/components/ehr/StatusGlyph';
import type { QaTaskStatus } from '@/types';

export const QA_STATUS_LABEL: Record<QaTaskStatus, string> = {
  pending: 'Ready for review',
  resubmitted: 'Resubmitted',
  approved: 'Approved',
  returned: 'Returned',
};

/**
 * Linear-style status glyphs: shape encodes lifecycle progress (half-filled
 * ring → solid check → undo arrow) so status reads without relying on color.
 */
const QA_STATUS_GLYPH: Record<QaTaskStatus, { variant: StatusGlyphVariant; color: string }> = {
  pending: { variant: 'half', color: '#f59e0b' },
  resubmitted: { variant: 'half', color: '#f59e0b' },
  approved: { variant: 'complete', color: '#10b981' },
  returned: { variant: 'returned', color: '#f97316' },
};

export function QaStatusGlyph({ status }: { status: QaTaskStatus }) {
  const glyph = QA_STATUS_GLYPH[status];
  return <StatusGlyph variant={glyph.variant} color={glyph.color} />;
}

/** Filter dropdown rows — same glyphs as chips and the status column. */
export function qaStatusFilterIcon(status: QaTaskStatus): ReactNode {
  return <QaStatusGlyph status={status} />;
}

export function QaStatusIndicator({ status }: { status: QaTaskStatus }) {
  return (
    <span className="flex items-center gap-1.5 text-xs">
      <QaStatusGlyph status={status} />
      {QA_STATUS_LABEL[status]}
    </span>
  );
}
