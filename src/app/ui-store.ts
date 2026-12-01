import { create } from 'zustand';

import { persistActiveSpace } from '@/data/active-space';

export type ViewMode = 'bento' | 'board' | 'graph' | 'gallery' | 'table';

interface UiState {
  sidebarCollapsed: boolean;
  mobileDrawerOpen: boolean;
  spaceId: string;
  spaceIndex: number;
  viewMode: ViewMode;
  commandOpen: boolean;
  toast: string | null;
  toggleSidebar: () => void;
  setMobileDrawerOpen: (open: boolean) => void;
  setSpace: (index: number, ids?: string[]) => void;
  setSpaceById: (id: string, index?: number) => void;
  nextSpace: (ids?: string[]) => void;
  prevSpace: (ids?: string[]) => void;
  setViewMode: (mode: ViewMode) => void;
  setCommandOpen: (open: boolean) => void;
  showToast: (message: string) => void;
  clearToast: () => void;
}

export const useUiStore = create<UiState>((set, get) => ({
  sidebarCollapsed: false,
  mobileDrawerOpen: false,
  spaceId: '',
  spaceIndex: 0,
  viewMode: 'bento',
  commandOpen: false,
  toast: null,

  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  setMobileDrawerOpen: (open) => set({ mobileDrawerOpen: open }),

  setSpaceById: (id, index = 0) => {
    set({ spaceId: id, spaceIndex: index });
    void persistActiveSpace(id);
  },

  setSpace: (index, ids) => {
    const id = ids?.[index];
    if (!id) return;
    set({ spaceIndex: index, spaceId: id });
    void persistActiveSpace(id);
  },

  nextSpace: (ids) => {
    const len = ids?.length ?? 1;
    const next = (get().spaceIndex + 1) % len;
    get().setSpace(next, ids);
  },

  prevSpace: (ids) => {
    const len = ids?.length ?? 1;
    const prev = (get().spaceIndex - 1 + len) % len;
    get().setSpace(prev, ids);
  },

  setViewMode: (mode) => set({ viewMode: mode }),

  setCommandOpen: (open) => set({ commandOpen: open }),

  showToast: (message) => set({ toast: message }),
  clearToast: () => set({ toast: null }),
}));