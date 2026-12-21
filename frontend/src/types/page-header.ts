import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface PageHeaderConfig {
  /** Control rendered before the icon (e.g. a back button on detail pages). */
  leading?: ReactNode;
  icon?: LucideIcon;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Badges or metadata shown after the title block. */
  extras?: ReactNode;
  /** Page-scoped actions (e.g. New Patient) rendered before global top-bar actions. */
  actions?: ReactNode;
}

export interface PageHeaderProps extends PageHeaderConfig {}

export interface PageHeaderContextValue {
  header: PageHeaderConfig | null;
  setHeader: (header: PageHeaderConfig | null) => void;
}
