import { useState } from 'react';

import { Badge, Popover, PopoverContent, PopoverTrigger } from '@lumena/ui';
import type { ConsequenceLane } from '@shared/qa';
import { QA_CITATIONS, type QaClockId } from '@shared/qa-citations';

export const CONSEQUENCE_LANE_LABELS: Record<ConsequenceLane, string> = {
  payment: 'Holds final claim',
  survey: 'Survey',
  apu: 'APU',
};

// Theme palette is gray/purple/red + semantic tokens only — rose/sky/violet
// render unstyled. Payment misses are irrecoverable money (alarm-adjacent
// red); APU takes brand purple; survey stays neutral.
const LANE_CLASSES: Record<ConsequenceLane, string> = {
  payment: 'bg-red-50 text-red-700 border-red-200',
  survey: 'bg-gray-100 text-gray-700 border-gray-200',
  apu: 'bg-purple-10 text-purple-800 border-purple-50',
};

export function ConsequenceTag({ lane }: { lane: ConsequenceLane }) {
  return (
    <Badge variant="outline" className={LANE_CLASSES[lane]}>
      {CONSEQUENCE_LANE_LABELS[lane]}
    </Badge>
  );
}

/**
 * Lane pill with a hover popover carrying the consequence sentence and the
 * statute — detail that used to sit inline in the row description. Renders a
 * plain pill when there's nothing to show.
 */
export function ConsequenceTagPopover({
  lane,
  consequence,
  citationId,
}: {
  lane: ConsequenceLane;
  consequence: string | null;
  citationId: string | null;
}) {
  const [open, setOpen] = useState(false);
  const entry =
    citationId !== null && citationId in QA_CITATIONS
      ? QA_CITATIONS[citationId as QaClockId]
      : null;
  if (!consequence && !entry) return <ConsequenceTag lane={lane} />;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span
          className="cursor-default"
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
        >
          <ConsequenceTag lane={lane} />
        </span>
      </PopoverTrigger>
      <PopoverContent
        className="max-w-sm space-y-1 text-sm"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {consequence ? <p>{consequence}</p> : null}
        {entry ? (
          <>
            <p className="font-medium">{entry.citation}</p>
            <p className="text-muted-foreground">{entry.window}</p>
          </>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
