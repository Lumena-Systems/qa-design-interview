import { Badge } from '@lumena/ui';
import type { UrgencyBand } from '@shared/qa';

const BAND_LABELS: Record<UrgencyBand, string> = {
  overdue: 'Late',
  due_2_days: '≤2 days',
  due_7_days: '3–7 days',
  upcoming: 'Upcoming',
  waiting: 'Waiting',
};

// Theme palette is gray/purple/red + semantic tokens only (ui/src/theme.css)
// — amber/yellow/slate utilities silently render unstyled. Urgency reads as a
// red-intensity ramp: the system's one alarm hue, dialed by closeness.
const BAND_CLASSES: Record<UrgencyBand, string> = {
  overdue: 'bg-red-100 text-red-800 border-red-200',
  due_2_days: 'bg-red-50 text-red-600 border-red-200',
  due_7_days: 'bg-warning-muted text-warning-muted-foreground border-warning-muted',
  upcoming: 'bg-gray-100 text-gray-700 border-gray-200',
  waiting: 'bg-gray-50 text-gray-500 border-gray-200',
};

export function UrgencyPill({ band, daysLeft }: { band: UrgencyBand; daysLeft: number | null }) {
  const suffix =
    band === 'overdue' && daysLeft !== null
      ? ` ${Math.abs(daysLeft)}d`
      : band === 'due_2_days' || band === 'due_7_days'
        ? daysLeft !== null
          ? ` ${daysLeft}d`
          : ''
        : '';
  return (
    <Badge variant="outline" className={BAND_CLASSES[band]}>
      {BAND_LABELS[band]}
      {suffix}
    </Badge>
  );
}
