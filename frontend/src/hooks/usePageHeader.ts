import { useEffect } from 'react';

import { usePageHeaderContext } from '@/components/ehr/PageHeaderProvider';
import type { PageHeaderConfig } from '@/types';

/** Registers page title chrome in the global top bar for the lifetime of the caller. */
export function usePageHeader(config: PageHeaderConfig | null): void {
  const { setHeader } = usePageHeaderContext();

  useEffect(() => {
    setHeader(config);
    return () => setHeader(null);
  }, [setHeader, config]);
}
