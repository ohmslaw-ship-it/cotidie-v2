import { converter, formatHex } from 'culori';

import { H, mixHue } from '@/theme/color-math';

import type { BackgroundSettings } from './schema';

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
  const c = Math.min(0.24, Math.max(0.12, (ok.c ?? 0.12) * 1.08));
  return formatHex({ mode: 'oklch', h, c, l }) ?? hex;
}

export function darkenForSilk(hex: string): string {
  const ok = toOklch(hex);
  if (!ok) return hex;
  return formatHex({ mode: 'oklch', h: ok.h ?? 0, c: (ok.c ?? 0.1) * 0.85, l: Math.max(0.18, (ok.l ?? 0.5) * 0.42) }) ?? hex;
}

export function paletteFromAccent(accentHex: string, dark: boolean): ResolvedPalette {
  return {
    base: dark ? H(toOklch(accentHex)?.h ?? 260, 8, 8) : H(toOklch(accentHex)?.h ?? 260, 6, 96),
    colors: [
      accentHex,
      shiftHue(accentHex, 28, true),
      shiftHue(accentHex, -28, true),
    ],
  };
}

const SPACE_PALETTES: Record<string, ResolvedPalette> = {
  life: {
    base: '#1A1218',
    colors: ['#FBBF24', '#FB7185', '#F59E0B'],
  },
  job: {
    base: '#0A1220',
    colors: ['#60A5FA', '#6366F1', '#818CF8'],
  },
  body: {
    base: '#081410',
    colors: ['#2DD4BF', '#22C55E', '#34D399'],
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

export function spaceAccentHex(spaceName: string, dark: boolean): string {
  return paletteForSpace(spaceName, dark).colors[0]!;
}

export function resolveBackgroundPalette(
  settings: BackgroundSettings,
  ctx: {
    accentHex: string;
    dark: boolean;
    spaceName: string;
  },
): ResolvedPalette {
  switch (settings.colorMode) {
    case 'followAccent':
      return paletteFromAccent(ctx.accentHex, ctx.dark);
    case 'custom':
      return {
        base: ctx.dark ? '#0C0C10' : '#F6F7FA',
        colors: [...settings.customColors],
      };
    case 'followSpace':
    default:
      return paletteForSpace(ctx.spaceName, ctx.dark);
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