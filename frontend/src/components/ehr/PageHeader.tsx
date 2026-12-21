import { usePageHeader } from '@/hooks/usePageHeader';
import type { PageHeaderProps } from '@/types';

/** Declarative page header — renders in the global top bar, not in page body. */
export function PageHeader(props: PageHeaderProps) {
  usePageHeader(props);
  return null;
}
