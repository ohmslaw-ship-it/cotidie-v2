import { converter, formatHex, wcagContrast } from 'culori';

import { clamp, contrastRatio, hexToRgb, H, rgbToHsl } from './color-math';

const toOklch = converter('oklch');
const toRgb = converter('rgb');

export interface DerivedAccent {
  ac: string;
  acH: string;
  acM: string;
  acOn: string;
  acLight: string;
  acDark: string;
  link: string;
}

function normalizeHex(hex: string): string {
  const trimmed = hex.trim().toUpperCase();
  if (/^#[0-9A-F]{6}$/i.test(trimmed)) return trimmed;
  if (/^#[0-9A-F]{3}$/i.test(trimmed)) {
    const h = trimmed.slice(1);
    return (
      '#' +
      h
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase()
    );
  }
  return '#F7768E';
}

export function deriveAccent(acHex: string, dark: boolean): DerivedAccent {
  const base = normalizeHex(acHex);
  const ok = toOklch(base);
  const l = ok?.l ?? 0.65;
  const c = ok?.c ?? 0.15;
  const h = ok?.h ?? 0;

  let accentL = dark ? clamp(l, 0.6, 0.76) : clamp(l, 0.3, 0.42);
  const chroma = Math.min(c, dark ? 0.2 : 0.22);
  let ac =
    formatHex({ mode: 'oklch', l: accentL, c: chroma, h }) ?? base;

  const hoverL = dark ? accentL + 0.07 : accentL - 0.07;
  const acH =
    formatHex({ mode: 'oklch', l: clamp(hoverL, 0.2, 0.9), c: Math.min(c, 0.22), h }) ??
    ac;

  const lightL = clamp(l, 0.6, 0.76);
  const darkL = clamp(l, 0.3, 0.42);
  const acLight =
    formatHex({ mode: 'oklch', l: lightL, c: Math.min(c, 0.2), h }) ?? ac;
  const acDark =
    formatHex({ mode: 'oklch', l: darkL, c: Math.min(c, 0.2), h }) ?? ac;

  const rgb = toRgb(ac);
  const acM =
    rgb && 'r' in rgb
      ? `rgba(${Math.round(rgb.r * 255)}, ${Math.round(rgb.g * 255)}, ${Math.round(rgb.b * 255)}, ${dark ? 0.16 : 0.12})`
      : `color-mix(in oklch, ${ac} ${dark ? '16%' : '12%'}, transparent)`;

  const white = '#ffffff';
  const nearBlack = '#111111';
  const [ah] = rgbToHsl(hexToRgb(ac));
  const fallbackDark = H(ah, 40, 9);

  const candidates = [white, nearBlack, fallbackDark];
  let acOn = white;
  let best = 0;
  for (const candidate of candidates) {
    const ratio = wcagContrast(ac, candidate) ?? contrastRatio(ac, candidate);
    if (ratio >= 4.5 && ratio > best) {
      best = ratio;
      acOn = candidate;
    }
  }
  if (best < 4.5) {
    for (const candidate of candidates) {
      const ratio = wcagContrast(ac, candidate) ?? contrastRatio(ac, candidate);
      if (ratio > best) {
        best = ratio;
        acOn = candidate;
      }
    }
  }

  for (let i = 0; i < 12 && best < 4.5; i += 1) {
    accentL = dark ? accentL - 0.02 : accentL + 0.02;
    accentL = clamp(accentL, 0.25, 0.82);
    ac = formatHex({ mode: 'oklch', l: accentL, c: chroma, h }) ?? ac;
    for (const candidate of candidates) {
      const ratio = wcagContrast(ac, candidate) ?? contrastRatio(ac, candidate);
      if (ratio >= 4.5 && ratio > best) {
        best = ratio;
        acOn = candidate;
        break;
      }
      if (ratio > best) {
        best = ratio;
        acOn = candidate;
      }
    }
  }

  const link =
    formatHex({
      mode: 'oklch',
      l: dark ? clamp(accentL + 0.05, 0.55, 0.85) : clamp(accentL - 0.02, 0.25, 0.5),
      c: Math.min(c * 1.05, 0.25),
      h,
    }) ?? ac;

  return { ac, acH, acM, acOn, acLight, acDark, link };
}

export function accentOnContrast(ac: string, acOn: string): number {
  return wcagContrast(ac, acOn) ?? contrastRatio(ac, acOn);
}