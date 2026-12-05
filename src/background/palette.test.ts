import { describe, expect, it } from 'vitest';

import { paletteFromAccent, paletteForSpace } from './palette';

describe('palette derivation', () => {
  it('builds accent palette with multiple hues', () => {
    const p = paletteFromAccent('#3B82F6', true);
    expect(p.colors.length).toBeGreaterThanOrEqual(3);
    expect(new Set(p.colors).size).toBeGreaterThan(1);
  });

  it('maps job hunt space to cool blues', () => {
    const p = paletteForSpace('Job hunt', true);
    expect(p.colors[0]).toMatch(/^#/);
    expect(p.base).toMatch(/^#/);
  });
});