import type { ReactNode } from 'react';

import { useColorMode } from '@/hooks/useColorMode';

export function ColorModeProvider({ children }: { children: ReactNode }) {
  useColorMode();
  return children;
}
