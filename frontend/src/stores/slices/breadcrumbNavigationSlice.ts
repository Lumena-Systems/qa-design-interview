import type { StateCreator } from 'zustand';

import type { BreadcrumbNavigationSlice } from '@/types';

export const createBreadcrumbNavigationSlice: StateCreator<BreadcrumbNavigationSlice> = (set) => ({
  navigationCrumb: null,
  setNavigationCrumb: (navigationCrumb) => set({ navigationCrumb }),
});
