export type ColorMode = 'light' | 'dark' | 'system';

export interface ColorModeSlice {
  colorMode: ColorMode;
  setColorMode: (mode: ColorMode) => void;
  toggleColorMode: () => void;
}
