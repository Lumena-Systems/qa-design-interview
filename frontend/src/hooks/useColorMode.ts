import { useEffect } from 'react';

import { applyDocumentTheme } from '@/constants/color-mode';
import { useUiStore } from '@/stores/useUiStore';

export function useColorMode(): void {
  const colorMode = useUiStore((s) => s.colorMode);

  useEffect(() => {
    applyDocumentTheme(colorMode);
  }, [colorMode]);

  useEffect(() => {
    if (colorMode !== 'system') return;

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyDocumentTheme('system');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [colorMode]);
}
