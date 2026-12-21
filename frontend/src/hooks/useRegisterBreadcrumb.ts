import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

import { useUiStore } from '@/stores/useUiStore';

/** Register the mounted page so the next drill-in can extend the breadcrumb trail. */
export function useRegisterBreadcrumb(label: string, to?: string): void {
  const location = useLocation();
  const setNavigationCrumb = useUiStore((s) => s.setNavigationCrumb);
  const path = to ?? `${location.pathname}${location.search}`;

  useEffect(() => {
    setNavigationCrumb({ label, to: path });
    return () => setNavigationCrumb(null);
  }, [label, path, setNavigationCrumb]);
}
