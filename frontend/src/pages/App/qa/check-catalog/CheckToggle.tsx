import { useId } from 'react';

export function CheckToggle({ enabled, onChange }: { enabled: boolean; onChange: (enabled: boolean) => void }) {
  const labelId = useId();
  return (
    <div className="flex items-center justify-between gap-3">
      <span id={labelId} className="text-sm font-medium">Check status</span>
      <button type="button" role="switch" aria-labelledby={labelId} aria-checked={enabled} onClick={() => onChange(!enabled)} className="flex items-center gap-2 rounded-md text-sm focus-visible:outline-2 focus-visible:outline-primary">
        <span className="relative h-5 w-9 rounded-full" style={{ backgroundColor: enabled ? 'var(--purple-500)' : 'var(--gray-300)' }}>
          <span className="absolute left-0.5 top-0.5 size-4 rounded-full transition-transform" style={{ backgroundColor: '#fff', transform: `translateX(${enabled ? 16 : 0}px)` }} />
        </span>
        <span className="w-6 text-left">{enabled ? 'On' : 'Off'}</span>
      </button>
    </div>
  );
}
