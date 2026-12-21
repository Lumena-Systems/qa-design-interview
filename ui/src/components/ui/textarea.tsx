import * as React from 'react';

import { cn } from '../../utils';

function Textarea({
  className,
  rows,
  ...props
}: React.ComponentProps<'textarea'>) {
  // When rows is explicitly set, use fixed sizing instead of content-based sizing
  const hasExplicitRows = rows !== undefined;

  return (
    <textarea
      data-slot="textarea"
      rows={rows}
      className={cn(
        'font-light border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive bg-background text-foreground flex w-full rounded-lg border px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
        hasExplicitRows ? 'min-h-0' : 'field-sizing-content min-h-16',
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
