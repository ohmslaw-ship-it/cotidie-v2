import { describe, expect, it } from 'vitest';

import { accentOnContrast, deriveAccent } from './accent-derivation';
import { contrastRatio } from './color-math';
import { PRESETS } from './presets';

describe('deriveAccent', () => {
  it('meets WCAG AA for on-accent text (>= 4.5)', () => {
    for (const preset of PRESETS) {
      for (const dark of [true, false] as const) {
        const d = deriveAccent(preset.ac, dark);
        const ratio = accentOnContrast(d.ac, d.acOn);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('derives custom hex accents with sufficient contrast', () => {
    const samples = ['#2F5BFF', '#C8553D', '#00FF88', '#8844FF', '#333333'];
    for (const hex of samples) {
      const d = deriveAccent(hex, true);
      expect(accentOnContrast(d.ac, d.acOn)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('produces distinct hover and light/dark variants', () => {
    const d = deriveAccent('#F7768E', true);
    expect(d.acH).not.toBe(d.ac);
    expect(d.acLight).toBeDefined();
    expect(d.acDark).toBeDefined();
    expect(d.link).toBeDefined();
  });

  it('matches legacy luminance contrast helper', () => {
    const d = deriveAccent('#F7768E', true);
    expect(contrastRatio(d.ac, d.acOn)).toBeGreaterThanOrEqual(4.5);
  });
});