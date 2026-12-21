import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';

import type { PatientChartCrumb } from '@/types';
import { resolveBreadcrumbTrail } from '@/utils/navigation-breadcrumbs';

/** Breadcrumb trail for the current page from router-carried navigation history. */
export function useNavigationBreadcrumbs(currentLabel: string): PatientChartCrumb[] {
  const location = useLocation();

  return useMemo(() => {
    if (location.key === 'default') {
      return [{ label: currentLabel }];
    }

    const ancestors = resolveBreadcrumbTrail(location.state);
    return [...ancestors, { label: currentLabel }];
  }, [currentLabel, location.key, location.state]);
}
