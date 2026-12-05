import { describe, expect, it } from 'vitest';

import {
  buildLightRaysProps,
  buildParticlesProps,
  particleBaseSizeFromSlider,
} from './build-props';
import { DEFAULT_BACKGROUND_SETTINGS } from './schema';
import { paletteForSpace } from './palette';

describe('particles/light rays props', () => {
  const palette = paletteForSpace('Life', true);

  it('uses demo-scale particle base size (not sub-pixel)', () => {
    expect(particleBaseSizeFromSlider(58)).toBeGreaterThanOrEqual(70);
    const props = buildParticlesProps(
      DEFAULT_BACKGROUND_SETTINGS,
      palette,
      'calm',
      { lightMode: false, journalFocused: false },
    );
    expect(props.particleBaseSize).toBeGreaterThanOrEqual(70);
    expect(props.cameraDistance).toBe(20);
    expect(props.particleSpread).toBe(10);
    expect(props.particleColors?.every((c) => /^#[0-9A-F]{6}$/.test(c))).toBe(true);
  });

  it('light rays use calm demo-ish spread/length and no pulsating', () => {
    const props = buildLightRaysProps(
      DEFAULT_BACKGROUND_SETTINGS,
      palette,
      'calm',
      { lightMode: false, journalFocused: false },
    );
    expect(props.pulsating).toBe(false);
    expect(props.lightSpread).toBeGreaterThan(0.75);
    expect(props.rayLength).toBeGreaterThan(1);
    expect(props.fadeDistance).toBe(1);
    expect(props.followMouse).toBe(false);
    expect(props.noiseAmount).toBe(0);
  });
});