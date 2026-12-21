import type { PageHeaderConfig } from '@/types';

export function EhrPageHeaderDisplay({
  leading,
  icon: Icon,
  title,
  subtitle,
  extras,
  actions,
}: PageHeaderConfig) {
  return (
    <>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {leading}
        {Icon ? <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden /> : null}
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold leading-tight text-foreground">{title}</h1>
          {subtitle ? (
            <p className="truncate text-[11px] leading-tight text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>
        {extras}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </>
  );
}
