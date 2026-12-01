import type { ThemePreset, ThemeSettings, UiFont } from './types';

export const PRESETS: ThemePreset[] = [
  {
    id: 'graphite',
    name: 'Graphite',
    note: 'near-black · rose',
    mode: 'dark',
    h: 285,
    s: 5,
    L: 6,
    ac: '#F7768E',
  },
  {
    id: 'ember',
    name: 'Ember',
    note: 'warm dark · amber',
    mode: 'dark',
    h: 26,
    s: 16,
    L: 7,
    ac: '#F2A65A',
  },
  {
    id: 'ink',
    name: 'Ink',
    note: 'blue-black · sky',
    mode: 'dark',
    h: 222,
    s: 26,
    L: 7.5,
    ac: '#7CC4FF',
  },
  {
    id: 'moss',
    name: 'Moss',
    note: 'green-black · lime',
    mode: 'dark',
    h: 125,
    s: 9,
    L: 6.5,
    ac: '#C6F36B',
  },
  {
    id: 'plum',
    name: 'Plum',
    note: 'violet dark · lilac',
    mode: 'dark',
    h: 268,
    s: 18,
    L: 8.5,
    ac: '#B69CFF',
  },
  {
    id: 'paper',
    name: 'Paper',
    note: 'warm light · cobalt',
    mode: 'light',
    h: 45,
    s: 24,
    L: 95.5,
    ac: '#2F5BFF',
  },
  {
    id: 'linen',
    name: 'Linen',
    note: 'cream light · terracotta',
    mode: 'light',
    h: 34,
    s: 40,
    L: 93.5,
    ac: '#C8553D',
  },
  {
    id: 'mist',
    name: 'Mist',
    note: 'cool light · teal',
    mode: 'light',
    h: 205,
    s: 24,
    L: 96,
    ac: '#0E9F8E',
  },
];

export const UI_FONTS: UiFont[] = [
  'Onest',
  'Inter Tight',
  'Manrope',
  'Schibsted Grotesk',
  'Instrument Sans',
];

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  preset: 'graphite',
  accent: null,
  warmth: 0,
  contrast: 1,
  wash: 3,
  font: 'Onest',
  density: 'comfortable',
  motion: 'on',
  osMotion: true,
  follow: false,
  darkPair: 'graphite',
  lightPair: 'paper',
};

export function getPreset(id: string): ThemePreset {
  const found = PRESETS.find((p) => p.id === id);
  if (found) return found;
  return PRESETS[0]!;
}