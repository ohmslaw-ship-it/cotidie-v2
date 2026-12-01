import { create } from 'zustand';

import type { SpaceId } from '@/features/spaces/data';

export type ViewMode = 'bento' | 'board' | 'graph' | 'gallery' | 'table';

interface UiState {
  sidebarCollapsed: boolean;
  mobileDrawerOpen: boolean;
  spaceId: SpaceId;
  spaceIndex: number;
  viewMode: ViewMode;
  commandOpen: boolean;
  toast: string | null;
  toggleSidebar: () => void;
  setMobileDrawerOpen: (open: boolean) => void;
  setSpace: (index: number) => void;
  nextSpace: () => void;
  prevSpace: () => void;
  setViewMode: (mode: ViewMode) => void;
  setCommandOpen: (open: boolean) => void;
  showToast: (message: string) => void;
  clearToast: () => void;
}

const SPACE_ORDER: SpaceId[] = ['life', 'jobs', 'body'];

export const useUiStore = create<UiState>((set, get) => ({
  sidebarCollapsed: false,
  mobileDrawerOpen: false,
  spaceId: 'life',
  spaceIndex: 0,
  viewMode: 'bento',
  commandOpen: false,
  toast: null,

  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  setMobileDrawerOpen: (open) => set({ mobileDrawerOpen: open }),

  setSpace: (index) => {
    const id = SPACE_ORDER[index];
    if (!id) return;
    set({ spaceIndex: index, spaceId: id });
  },

  nextSpace: () => {
    const next = (get().spaceIndex + 1) % SPACE_ORDER.length;
    get().setSpace(next);
  },

  prevSpace: () => {
    const prev = (get().spaceIndex - 1 + SPACE_ORDER.length) % SPACE_ORDER.length;
    get().setSpace(prev);
  },

  setViewMode: (mode) => set({ viewMode: mode }),

  setCommandOpen: (open) => set({ commandOpen: open }),

  showToast: (message) => set({ toast: message }),
  clearToast: () => set({ toast: null }),
}));