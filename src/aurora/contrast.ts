import { contrastRatio, relativeLuminance } from '@/theme/color-math';

import type { ResolvedPalette } from './palette';

function paletteMidLuminance(palette: ResolvedPalette): number {
  const samples = [palette.base, ...palette.colors];
  let sum = 0;
  for (const c of samples) sum += relativeLuminance(c);
  return sum / samples.length;
}

function luminanceToHex(lum: number): string {
  const v = Math.round(Math.sqrt(lum) * 255);
  const h = v.toString(16).padStart(2, '0');
  return `#${h}${h}${h}`;
}

/** Raise dim overlay when text/background contrast would fail WCAG AA on glass tiles. */
export function effectiveDimPercent(
  userDim: number,
  palette: ResolvedPalette,
  textHex: string,
  minRatio = 4.5,
): number {
  let dim = userDim;
  const mid = luminanceToHex(paletteMidLuminance(palette));
  for (let i = 0; i < 12; i++) {
    const overlayLum = paletteMidLuminance(palette) * (1 - dim / 100);
    const effectiveBg = luminanceToHex(overlayLum);
    if (contrastRatio(textHex, effectiveBg) >= minRatio) break;
    dim = Math.min(60, dim + 4);
  }
  if (contrastRatio(textHex, mid) < minRatio && dim < 60) {
    dim = Math.min(60, Math.max(dim, userDim + 8));
  }
  return dim;
}