import { create } from 'zustand';
import { createBreadcrumbNavigationSlice } from './slices/breadcrumbNavigationSlice';
import { createColorModeSlice } from './slices/colorModeSlice';
import { createWorklistConsoleSlice } from './slices/worklistConsoleSlice';
import type { BreadcrumbNavigationSlice, ColorModeSlice, WorklistConsoleSlice } from '@/types';

export const useUiStore = create<BreadcrumbNavigationSlice & ColorModeSlice & WorklistConsoleSlice>()((...args) => ({
  ...createBreadcrumbNavigationSlice(...args),
  ...createColorModeSlice(...args),
  ...createWorklistConsoleSlice(...args),
}));
