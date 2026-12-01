import { create } from 'zustand';

export type JournalListFilter = {
  query: string;
  tag: string | null;
  mood: number | null;
  from: string | null;
  to: string | null;
};

interface JournalUi {
  railOpen: boolean;
  focusMode: boolean;
  typewriterScroll: boolean;
  listFilter: JournalListFilter;
  saveStatus: 'idle' | 'saving' | 'saved';
  savedAt: string | null;
  historyOpen: boolean;
  promptDismissed: boolean;
  promptIndex: number;
  toggleRail: () => void;
  setFocusMode: (on: boolean) => void;
  setTypewriterScroll: (on: boolean) => void;
  setListFilter: (patch: Partial<JournalListFilter>) => void;
  setSaveStatus: (status: JournalUi['saveStatus'], at?: string) => void;
  setHistoryOpen: (open: boolean) => void;
  dismissPrompt: () => void;
  shufflePrompt: (count: number) => void;
}

export const useJournalStore = create<JournalUi>((set) => ({
  railOpen: true,
  focusMode: false,
  typewriterScroll: false,
  listFilter: { query: '', tag: null, mood: null, from: null, to: null },
  saveStatus: 'idle',
  savedAt: null,
  historyOpen: false,
  promptDismissed: false,
  promptIndex: 0,
  toggleRail: () => set((s) => ({ railOpen: !s.railOpen })),
  setFocusMode: (on) => set({ focusMode: on }),
  setTypewriterScroll: (on) => set({ typewriterScroll: on }),
  setListFilter: (patch) => set((s) => ({ listFilter: { ...s.listFilter, ...patch } })),
  setSaveStatus: (status, at) =>
    set({ saveStatus: status, savedAt: at ?? (status === 'saved' ? new Date().toISOString() : null) }),
  setHistoryOpen: (open) => set({ historyOpen: open }),
  dismissPrompt: () => set({ promptDismissed: true }),
  shufflePrompt: (count) =>
    set({
      promptIndex: Math.floor(Math.random() * Math.max(1, count)),
      promptDismissed: false,
    }),
}));