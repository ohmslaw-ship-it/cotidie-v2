import type { BackgroundPresetId } from './schema';

export interface BackgroundPalettePreset {
  id: BackgroundPresetId;
  name: string;
  colors: [string, string, string, string?, string?];
  base: string;
}

export const BACKGROUND_PALETTE_PRESETS: BackgroundPalettePreset[] = [
  {
    id: 'northernLights',
    name: 'Northern Lights',
    base: '#0A1628',
    colors: ['#2DD4BF', '#22D3EE', '#6366F1', '#A78BFA'],
  },
  {
    id: 'sunset',
    name: 'Sunset',
    base: '#1A1020',
    colors: ['#FB923C', '#F472B6', '#E879F9', '#FBBF24'],
  },
  {
    id: 'deepOcean',
    name: 'Deep Ocean',
    base: '#041018',
    colors: ['#0E7490', '#2563EB', '#1D4ED8', '#06B6D4'],
  },
  {
    id: 'ember',
    name: 'Ember',
    base: '#140A08',
    colors: ['#F97316', '#EF4444', '#DC2626', '#FBBF24'],
  },
  {
    id: 'forest',
    name: 'Forest',
    base: '#081210',
    colors: ['#22C55E', '#84CC16', '#14B8A6', '#4ADE80'],
  },
  {
    id: 'synthwave',
    name: 'Synthwave',
    base: '#120818',
    colors: ['#E879F9', '#C026D3', '#6366F1', '#22D3EE'],
  },
  {
    id: 'monochrome',
    name: 'Monochrome',
    base: '#101010',
    colors: ['#737373', '#A3A3A3', '#525252', '#D4D4D4'],
  },
];

export function getBackgroundPreset(id: BackgroundPresetId): BackgroundPalettePreset {
  return BACKGROUND_PALETTE_PRESETS.find((p) => p.id === id) ?? BACKGROUND_PALETTE_PRESETS[0]!;
}

export function nextBackgroundPresetId(current: BackgroundPresetId): BackgroundPresetId {
  const i = BACKGROUND_PALETTE_PRESETS.findIndex((p) => p.id === current);
  const next = BACKGROUND_PALETTE_PRESETS[(i + 1) % BACKGROUND_PALETTE_PRESETS.length]!;
  return next.id;
}