import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import type { PageHeaderConfig, PageHeaderContextValue } from '@/types';

const PageHeaderContext = createContext<PageHeaderContextValue | null>(null);

export function PageHeaderProvider({ children }: { children: ReactNode }) {
  const [header, setHeader] = useState<PageHeaderConfig | null>(null);
  const value = useMemo<PageHeaderContextValue>(
    () => ({
      header,
      setHeader,
    }),
    [header],
  );

  return <PageHeaderContext.Provider value={value}>{children}</PageHeaderContext.Provider>;
}

export function usePageHeaderContext(): PageHeaderContextValue {
  const ctx = useContext(PageHeaderContext);
  if (!ctx) {
    throw new Error('usePageHeaderContext must be used within PageHeaderProvider');
  }
  return ctx;
}

export function usePageHeaderValue(): PageHeaderConfig | null {
  return useContext(PageHeaderContext)?.header ?? null;
}
