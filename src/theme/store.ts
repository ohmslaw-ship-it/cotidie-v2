import { create } from 'zustand';

import { applyThemeToDocument, listenSystemScheme, resolveActivePreset } from './apply-theme';
import { computeTokens } from './tokens';
import { DEFAULT_THEME_SETTINGS, getPreset } from './presets';
import { exportThemeJson, loadThemeSettings, saveThemeSettings } from './storage';
import type { ThemePreset, ThemeSettings, ThemeTokens } from './types';

interface ThemeState {
  settings: ThemeSettings;
  activePreset: ThemePreset;
  tokens: ThemeTokens;
  patchSettings: (patch: Partial<ThemeSettings>) => void;
  resetToPresetDefaults: () => void;
  copyThemeJson: () => Promise<void>;
  hydrate: () => void;
}

let systemUnsub: (() => void) | null = null;

function syncTheme(settings: ThemeSettings, persist = true): {
  preset: ThemePreset;
  tokens: ThemeTokens;
} {
  const preset = applyThemeToDocument(settings, { persist });
  if (persist) saveThemeSettings(settings);
  const tokens = computeTokens(preset, settings);
  return { preset, tokens };
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  settings: loadThemeSettings(),
  activePreset: resolveActivePreset(loadThemeSettings()),
  tokens: computeTokens(
    resolveActivePreset(loadThemeSettings()),
    loadThemeSettings(),
  ),

  patchSettings: (patch) => {
    const settings = { ...get().settings, ...patch };
    const { preset, tokens } = syncTheme(settings);
    set({ settings, activePreset: preset, tokens });
  },

  resetToPresetDefaults: () => {
    const settings: ThemeSettings = {
      ...get().settings,
      accent: null,
      warmth: DEFAULT_THEME_SETTINGS.warmth,
      contrast: DEFAULT_THEME_SETTINGS.contrast,
      wash: DEFAULT_THEME_SETTINGS.wash,
      font: DEFAULT_THEME_SETTINGS.font,
      density: DEFAULT_THEME_SETTINGS.density,
      motion: DEFAULT_THEME_SETTINGS.motion,
    };
    const { preset, tokens } = syncTheme(settings);
    set({ settings, activePreset: preset, tokens });
  },

  copyThemeJson: async () => {
    const json = exportThemeJson(get().settings);
    await navigator.clipboard.writeText(json);
  },

  hydrate: () => {
    const settings = loadThemeSettings();
    const preset = resolveActivePreset(settings);
    const tokens = computeTokens(preset, settings);
    applyThemeToDocument(settings, { persist: false });
    set({ settings, activePreset: preset, tokens });

    if (systemUnsub) systemUnsub();
    systemUnsub = listenSystemScheme(() => {
      if (get().settings.follow) {
        const { preset: p, tokens: t } = syncTheme(get().settings);
        set({ activePreset: p, tokens: t });
      }
    });
  },
}));

export function tokensForPresetPreview(
  presetId: string,
  settings: ThemeSettings,
): ThemeTokens {
  const preset = getPreset(presetId);
  return computeTokens(preset, {
    ...settings,
    accent: null,
    warmth: 0,
    contrast: 1,
  });
}