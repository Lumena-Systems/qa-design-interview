import { ChevronRight, MoreHorizontal } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router-dom';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@lumena/ui';

import type { BreadcrumbsProps } from '@/types/breadcrumbs';
import { buildRenderableBreadcrumbs } from '@/utils/navigation-breadcrumbs';

export function Breadcrumbs({ crumbs, hideCurrentLabel }: BreadcrumbsProps) {
  const items = buildRenderableBreadcrumbs(crumbs);

  // When hideCurrentLabel is true, check whether anything would render.
  // A sole 'current' item with hideCurrentLabel produces nothing.
  const hasVisible = items.some((item) => !(hideCurrentLabel && item.kind === 'current'));
  if (!hasVisible) return null;

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-xs">
      {items.map((item, index) => (
        <Fragment key={`${item.kind}-${index}`}>
          {index > 0 && (
            <ChevronRight aria-hidden="true" className="size-3 shrink-0 text-muted-foreground/60" />
          )}
          {item.kind === 'link' ? (
            <Link
              to={item.crumb.to!}
              className="max-w-[12rem] shrink-0 truncate text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.crumb.label}
            </Link>
          ) : null}
          {item.kind === 'ellipsis' ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Show ${item.hidden.length} hidden breadcrumb sections`}
                  className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <MoreHorizontal className="size-3.5" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="max-w-xs">
                {item.hidden.map((crumb) => (
                  <DropdownMenuItem key={`${crumb.label}-${crumb.to}`} asChild>
                    <Link to={crumb.to!} className="truncate">
                      {crumb.label}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
          {item.kind === 'current' && !hideCurrentLabel ? (
            <span aria-current="page" className="min-w-0 truncate font-medium text-foreground">
              {item.label}
            </span>
          ) : null}
        </Fragment>
      ))}
    </nav>
  );
}
