import { useCallback } from 'react';
import type { NavigateOptions } from 'react-router-dom';
import { useLocation, useNavigate } from 'react-router-dom';

import { useUiStore } from '@/stores/useUiStore';
import { resolveBreadcrumbTrail } from '@/utils/navigation-breadcrumbs';

type DrillInTarget = string | { pathname: string; search?: string };

function toPath(target: DrillInTarget): string {
  if (typeof target === 'string') return target;
  return `${target.pathname}${target.search ?? ''}`;
}

/** Navigate to a drill-in page while preserving the in-app breadcrumb trail. */
export function useDrillInNavigate() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentCrumb = useUiStore((s) => s.navigationCrumb);

  return useCallback(
    (target: DrillInTarget, options?: NavigateOptions) => {
      const ancestors = resolveBreadcrumbTrail(location.state);
      const trail = currentCrumb ? [...ancestors, currentCrumb] : ancestors;

      navigate(toPath(target), {
        ...options,
        state: {
          ...(typeof options?.state === 'object' && options.state !== null ? options.state : {}),
          trail,
        },
      });
    },
    [currentCrumb, location.state, navigate],
  );
}
