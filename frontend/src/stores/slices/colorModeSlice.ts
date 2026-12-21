import type { StateCreator } from 'zustand';

import { COLOR_MODE_STORAGE_KEY, readStoredColorMode } from '@/constants/color-mode';
import type { ColorMode, ColorModeSlice } from '@/types';

function persistColorMode(mode: ColorMode): void {
  try {
    localStorage.setItem(COLOR_MODE_STORAGE_KEY, mode);
  } catch {
    // ignore quota / private browsing
  }
}

export const createColorModeSlice: StateCreator<ColorModeSlice> = (set, get) => ({
  colorMode: readStoredColorMode(),
  setColorMode: (mode) => {
    persistColorMode(mode);
    set({ colorMode: mode });
  },
  toggleColorMode: () => {
    const next: ColorMode = get().colorMode === 'light' ? 'dark' : 'light';
    persistColorMode(next);
    set({ colorMode: next });
  },
});
