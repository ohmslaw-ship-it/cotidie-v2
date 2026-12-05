import { create } from 'zustand';

import { settingsRepo } from '@/data/repos/settings';
import { useThemeStore } from '@/theme/store';

import { applyBackgroundDocument } from './apply-document';
import { nextBackgroundPresetId } from './presets';
import { resolveBackgroundPalette, type ResolvedPalette } from './palette';
import {
  BACKGROUND_SETTINGS_KEY,
  DEFAULT_BACKGROUND_SETTINGS,
  parseBackgroundSettings,
  type BackgroundSettings,
} from './schema';

interface BackgroundState {
  settings: BackgroundSettings;
  palette: ResolvedPalette;
  effectiveDim: number;
  hydrated: boolean;
  patchSettings: (patch: Partial<BackgroundSettings>) => void;
  nextPreset: () => void;
  toggleStaticMotion: () => void;
  hydrate: () => Promise<void>;
  syncPalette: (spaceName: string) => void;
  activeSpaceName: string;
  setActiveSpaceName: (name: string) => void;
}

async function persist(settings: BackgroundSettings): Promise<void> {
  await settingsRepo.set(BACKGROUND_SETTINGS_KEY, settings);
}

function themeCtx(spaceName: string) {
  const theme = useThemeStore.getState();
  return {
    accentHex: theme.settings.accent ?? theme.activePreset.ac,
    dark: theme.tokens.dark,
    spaceName,
    textHex: theme.tokens.tx,
  };
}

function computeAndApply(settings: BackgroundSettings, spaceName: string): ResolvedPalette {
  const palette = resolveBackgroundPalette(settings, themeCtx(spaceName));
  const dim = applyBackgroundDocument(settings, palette, themeCtx(spaceName).textHex);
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
  activeSpaceName: 'Life',

  setActiveSpaceName: (name) => set({ activeSpaceName: name }),

  patchSettings: (patch) => {
    const settings = { ...get().settings, ...patch };
    const spaceName = currentSpaceName();
    computeAndApply(settings, spaceName);
    set({ settings });
    void persist(settings);
  },

  nextPreset: () => {
    const settings = {
      ...get().settings,
      colorMode: 'preset' as const,
      preset: nextBackgroundPresetId(get().settings.preset),
    };
    computeAndApply(settings, currentSpaceName());
    set({ settings });
    void persist(settings);
  },

  toggleStaticMotion: () => {
    const next = get().settings.motion === 'static' ? 'slow' : 'static';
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