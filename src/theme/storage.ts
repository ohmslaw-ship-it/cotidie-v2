import { DEFAULT_THEME_SETTINGS } from './presets';
import type { Density, MotionPref, ThemePresetId, ThemeSettings, UiFont } from './types';

const STORAGE_KEY = 'cotidie-theme';

const PRESET_IDS: ThemePresetId[] = [
  'graphite',
  'ember',
  'ink',
  'moss',
  'plum',
  'paper',
  'linen',
  'mist',
];

const FONTS: UiFont[] = [
  'Onest',
  'Inter Tight',
  'Manrope',
  'Schibsted Grotesk',
  'Instrument Sans',
];

const DENSITIES: Density[] = ['compact', 'comfortable', 'roomy'];
const MOTIONS: MotionPref[] = ['on', 'reduced', 'off'];

function isPresetId(v: unknown): v is ThemePresetId {
  return typeof v === 'string' && PRESET_IDS.includes(v as ThemePresetId);
}

function isFont(v: unknown): v is UiFont {
  return typeof v === 'string' && FONTS.includes(v as UiFont);
}

function isDensity(v: unknown): v is Density {
  return typeof v === 'string' && DENSITIES.includes(v as Density);
}

function isMotion(v: unknown): v is MotionPref {
  return typeof v === 'string' && MOTIONS.includes(v as MotionPref);
}

export function loadThemeSettings(): ThemeSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_THEME_SETTINGS };
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return { ...DEFAULT_THEME_SETTINGS };
    }
    const o = parsed as Record<string, unknown>;
    const next: ThemeSettings = { ...DEFAULT_THEME_SETTINGS };
    if (isPresetId(o['preset'])) next.preset = o['preset'];
    if (o['accent'] === null || typeof o['accent'] === 'string') {
      next.accent = o['accent'] as string | null;
    }
    if (typeof o['warmth'] === 'number') next.warmth = o['warmth'];
    if (typeof o['contrast'] === 'number') next.contrast = o['contrast'];
    if (typeof o['wash'] === 'number') next.wash = o['wash'];
    if (isFont(o['font'])) next.font = o['font'];
    if (isDensity(o['density'])) next.density = o['density'];
    if (isMotion(o['motion'])) next.motion = o['motion'];
    if (typeof o['osMotion'] === 'boolean') next.osMotion = o['osMotion'];
    if (typeof o['follow'] === 'boolean') next.follow = o['follow'];
    if (isPresetId(o['darkPair'])) next.darkPair = o['darkPair'];
    if (isPresetId(o['lightPair'])) next.lightPair = o['lightPair'];
    return next;
  } catch {
    return { ...DEFAULT_THEME_SETTINGS };
  }
}

export function saveThemeSettings(settings: ThemeSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* ignore quota */
  }
}

export function exportThemeJson(settings: ThemeSettings): string {
  return JSON.stringify(settings, null, 2);
}