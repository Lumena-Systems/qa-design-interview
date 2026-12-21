import { Scale } from 'lucide-react';

import { Popover, PopoverContent, PopoverTrigger } from '@lumena/ui';
import { QA_CITATIONS, type QaClockId } from '@shared/qa-citations';

export function CitationPopover({ citationId }: { citationId: QaClockId }) {
  const entry = QA_CITATIONS[citationId];
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Regulatory citation: ${entry.citation}`}
          className="inline-flex items-center gap-1 rounded-sm text-[11px] text-muted-foreground underline decoration-dotted underline-offset-2 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Scale className="size-3" />
          {entry.citation.split(';')[0]}
        </button>
      </PopoverTrigger>
      <PopoverContent className="max-w-sm space-y-1 text-sm">
        <p className="font-medium">{entry.citation}</p>
        <p className="text-muted-foreground">{entry.window}</p>
      </PopoverContent>
    </Popover>
  );
}
