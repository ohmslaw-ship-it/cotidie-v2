import { converter, formatHex } from 'culori';

import { H, mixHue } from '@/theme/color-math';

import { getBackgroundPreset } from './presets';
import type { BackgroundPresetId, BackgroundSettings } from './schema';

const toOklch = converter('oklch');

export interface ResolvedPalette {
  base: string;
  colors: string[];
}

function shiftHue(hex: string, degrees: number, light = false): string {
  const ok = toOklch(hex);
  if (!ok || ok.h === undefined) return hex;
  const h = mixHue(ok.h, ok.h + degrees, 1);
  const l = light ? Math.min(0.92, (ok.l ?? 0.5) + 0.08) : Math.max(0.22, (ok.l ?? 0.5) - 0.12);
  const c = Math.min(0.22, (ok.c ?? 0.12) * 1.05);
  return formatHex({ mode: 'oklch', h, c, l }) ?? hex;
}

export function paletteFromAccent(accentHex: string, dark: boolean): ResolvedPalette {
  return {
    base: dark ? H(toOklch(accentHex)?.h ?? 260, 8, 8) : H(toOklch(accentHex)?.h ?? 260, 6, 96),
    colors: [
      accentHex,
      shiftHue(accentHex, 30, true),
      shiftHue(accentHex, -30, true),
      shiftHue(accentHex, 60, true),
      shiftHue(accentHex, -60, true),
    ],
  };
}

const SPACE_PALETTES: Record<string, ResolvedPalette> = {
  life: {
    base: '#1A1410',
    colors: ['#F59E0B', '#FB7185', '#F97316', '#FBBF24'],
  },
  job: {
    base: '#0A1220',
    colors: ['#3B82F6', '#6366F1', '#14B8A6', '#22D3EE'],
  },
  body: {
    base: '#081410',
    colors: ['#22C55E', '#84CC16', '#06B6D4', '#4ADE80'],
  },
};

function spaceKey(name: string): keyof typeof SPACE_PALETTES {
  const n = name.toLowerCase();
  if (n.includes('job') || n.includes('hunt') || n.includes('work')) return 'job';
  if (n.includes('body') || n.includes('health') || n.includes('fit')) return 'body';
  return 'life';
}

export function paletteForSpace(spaceName: string, dark: boolean): ResolvedPalette {
  const raw = SPACE_PALETTES[spaceKey(spaceName)]!;
  if (!dark) {
    return {
      base: '#F4F6FA',
      colors: raw.colors.map((c) => shiftHue(c, 0, true)),
    };
  }
  return raw;
}

type TimeSlot = 'dawn' | 'day' | 'dusk' | 'night';

function timeSlot(hour: number): TimeSlot {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

const TIME_PALETTES: Record<TimeSlot, ResolvedPalette> = {
  dawn: { base: '#1A1520', colors: ['#F9A8D4', '#FDBA74', '#A78BFA', '#FDE68A'] },
  day: { base: '#E8EEF8', colors: ['#60A5FA', '#38BDF8', '#A5B4FC', '#FDE047'] },
  dusk: { base: '#1A1028', colors: ['#F472B6', '#FB923C', '#818CF8', '#FBBF24'] },
  night: { base: '#060B14', colors: ['#312E81', '#1E3A8A', '#0E7490', '#4C1D95'] },
};

export function paletteForTimeOfDay(date = new Date(), dark: boolean): ResolvedPalette {
  const slot = timeSlot(date.getHours());
  const p = TIME_PALETTES[slot];
  if (dark || slot === 'day') return p;
  return {
    base: '#F8FAFC',
    colors: p.colors.map((c) => shiftHue(c, 0, true)),
  };
}

export function paletteForCycle(
  settings: BackgroundSettings,
  dark: boolean,
  now = Date.now(),
): ResolvedPalette {
  const minutes = settings.cycleMinutes;
  const period = minutes * 60 * 1000;
  const t = (now % period) / period;
  const hue = t * 360;
  const anchor = H(hue, dark ? 55 : 48, dark ? 62 : 58);
  return paletteFromAccent(anchor, dark);
}

export function paletteForPreset(id: BackgroundPresetId, dark: boolean): ResolvedPalette {
  const preset = getBackgroundPreset(id);
  if (!dark) {
    return {
      base: '#F2F4F8',
      colors: preset.colors.filter(Boolean).map((c) => shiftHue(c!, 0, true)) as string[],
    };
  }
  return {
    base: preset.base,
    colors: preset.colors.filter(Boolean) as string[],
  };
}

export function resolveBackgroundPalette(
  settings: BackgroundSettings,
  ctx: {
    accentHex: string;
    dark: boolean;
    spaceName: string;
    now?: number;
  },
): ResolvedPalette {
  switch (settings.colorMode) {
    case 'accent':
      return paletteFromAccent(ctx.accentHex, ctx.dark);
    case 'perSpace':
      return paletteForSpace(ctx.spaceName, ctx.dark);
    case 'timeOfDay':
      return paletteForTimeOfDay(new Date(ctx.now ?? Date.now()), ctx.dark);
    case 'cycle':
      return paletteForCycle(settings, ctx.dark, ctx.now);
    case 'custom':
      return {
        base: ctx.dark ? '#0C0C10' : '#F6F7FA',
        colors: [...settings.customColors],
      };
    case 'preset':
    default:
      return paletteForPreset(settings.preset, ctx.dark);
  }
}

export function lerpPalettes(a: ResolvedPalette, b: ResolvedPalette, t: number): ResolvedPalette {
  const clampT = Math.max(0, Math.min(1, t));
  if (clampT <= 0) return a;
  if (clampT >= 1) return b;
  const mix = (x: string, y: string) => {
    const ox = toOklch(x);
    const oy = toOklch(y);
    if (!ox || !oy) return clampT < 0.5 ? x : y;
    return (
      formatHex({
        mode: 'oklch',
        h: mixHue(ox.h ?? 0, oy.h ?? 0, clampT),
        c: (ox.c ?? 0) * (1 - clampT) + (oy.c ?? 0) * clampT,
        l: (ox.l ?? 0) * (1 - clampT) + (oy.l ?? 0) * clampT,
      }) ?? x
    );
  };
  const count = Math.max(a.colors.length, b.colors.length);
  const colors: string[] = [];
  for (let i = 0; i < count; i++) {
    colors.push(mix(a.colors[i] ?? a.colors[0]!, b.colors[i] ?? b.colors[0]!));
  }
  return { base: mix(a.base, b.base), colors };
}