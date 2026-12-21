import { Badge } from '@lumena/ui';
import type { FindingSeverity } from '@shared/qa-policy';

const SEVERITY_LABELS: Record<FindingSeverity, string> = {
  high: 'High',
  mid: 'Mid',
};

// Theme palette is gray/purple/red + semantic tokens only — amber renders
// unstyled, so mid severity uses the warning tokens.
const SEVERITY_CLASSES: Record<FindingSeverity, string> = {
  high: 'bg-red-50 text-red-700 border-red-200',
  mid: 'bg-warning-muted text-warning-muted-foreground border-warning-muted',
};

export function FindingSeverityBadge({ severity }: { severity: FindingSeverity }) {
  return (
    <Badge variant="outline" className={SEVERITY_CLASSES[severity]}>
      {SEVERITY_LABELS[severity]}
    </Badge>
  );
}
