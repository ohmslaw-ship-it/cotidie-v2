import { create } from 'zustand';

import { settingsRepo } from '@/data/repos/settings';
import { useThemeStore } from '@/theme/store';

import { applyBackgroundDocument } from './apply-document';
import { resolveBackgroundPalette, spaceAccentHex, type ResolvedPalette } from './palette';
import {
  BACKGROUND_SETTINGS_KEY,
  DEFAULT_BACKGROUND_SETTINGS,
  parseBackgroundSettings,
  resetBackgroundSettings,
  type BackgroundAdvanced,
  type BackgroundKind,
  type BackgroundSettings,
} from './schema';

export type BackgroundSettingsPatch = Omit<Partial<BackgroundSettings>, 'advanced'> & {
  advanced?: Partial<BackgroundAdvanced>;
};

interface BackgroundState {
  settings: BackgroundSettings;
  palette: ResolvedPalette;
  effectiveDim: number;
  hydrated: boolean;
  journalEditorFocused: boolean;
  patchSettings: (patch: BackgroundSettingsPatch) => void;
  resetSettings: () => void;
  cycleKind: () => void;
  toggleStillMotion: () => void;
  hydrate: () => Promise<void>;
  syncPalette: (spaceName: string) => void;
  activeSpaceName: string;
  setActiveSpaceName: (name: string) => void;
  setJournalEditorFocused: (focused: boolean) => void;
}

async function persist(settings: BackgroundSettings): Promise<void> {
  await settingsRepo.set(BACKGROUND_SETTINGS_KEY, settings);
}

const KIND_CYCLE: BackgroundKind[] = ['silk', 'aurora', 'particles', 'lightRays', 'solid'];

function themeCtx(spaceName: string) {
  const theme = useThemeStore.getState();
  return {
    accentHex: theme.settings.accent ?? theme.activePreset.ac,
    dark: theme.tokens.dark,
    spaceName,
    textHex: theme.tokens.tx,
  };
}

function maybeHarmonizeAccent(settings: BackgroundSettings, spaceName: string): void {
  if (settings.colorMode !== 'followSpace') return;
  const ctx = themeCtx(spaceName);
  const accent = spaceAccentHex(spaceName, ctx.dark);
  const theme = useThemeStore.getState();
  if (theme.settings.accent !== accent) {
    useThemeStore.getState().patchSettings({ accent });
  }
}

function computeAndApply(settings: BackgroundSettings, spaceName: string): ResolvedPalette {
  const ctx = themeCtx(spaceName);
  const palette = resolveBackgroundPalette(settings, ctx);
  const dim = applyBackgroundDocument(settings, palette, ctx.textHex);
  maybeHarmonizeAccent(settings, spaceName);
  useBackgroundStore.setState({ palette, effectiveDim: dim });
  return palette;
}

function currentSpaceName(): string {
  return useBackgroundStore.getState().activeSpaceName || 'Life';
}

export const useBackgroundStore = create<BackgroundState>((set, get) => ({
  settings: DEFAULT_BACKGROUND_SETTINGS,
  palette: resolveBackgroundPalette(DEFAULT_BACKGROUND_SETTINGS, {
    accentHex: '#F7768E',
    dark: true,
    spaceName: 'Life',
  }),
  effectiveDim: DEFAULT_BACKGROUND_SETTINGS.dim,
  hydrated: false,
  journalEditorFocused: false,
  activeSpaceName: 'Life',

  setActiveSpaceName: (name) => set({ activeSpaceName: name }),

  setJournalEditorFocused: (journalEditorFocused) => set({ journalEditorFocused }),

  patchSettings: (patch) => {
    const settings: BackgroundSettings = {
      ...get().settings,
      ...patch,
      advanced: { ...get().settings.advanced, ...patch.advanced },
    };
    const spaceName = currentSpaceName();
    computeAndApply(settings, spaceName);
    set({ settings });
    void persist(settings);
  },

  resetSettings: () => {
    const settings = resetBackgroundSettings();
    computeAndApply(settings, currentSpaceName());
    set({ settings });
    void persist(settings);
  },

  cycleKind: () => {
    const idx = KIND_CYCLE.indexOf(get().settings.kind);
    const kind = KIND_CYCLE[(idx + 1) % KIND_CYCLE.length]!;
    get().patchSettings({ kind });
  },

  toggleStillMotion: () => {
    const next = get().settings.motion === 'still' ? 'calm' : 'still';
    get().patchSettings({ motion: next });
  },

  hydrate: async () => {
    const raw = await settingsRepo.get(BACKGROUND_SETTINGS_KEY);
    const settings = parseBackgroundSettings(raw ?? DEFAULT_BACKGROUND_SETTINGS);
    computeAndApply(settings, currentSpaceName());
    set({ settings, hydrated: true });
  },

  syncPalette: (spaceName) => {
    computeAndApply(get().settings, spaceName);
  },
}));

export function subscribeThemePaletteResync(): () => void {
  return useThemeStore.subscribe(() => {
    const bg = useBackgroundStore.getState();
    if (!bg.hydrated) return;
    bg.syncPalette(currentSpaceName());
  });
}