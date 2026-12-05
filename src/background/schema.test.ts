import { describe, expect, it } from 'vitest';

import {
  backgroundSettingsSchema,
  DEFAULT_BACKGROUND_SETTINGS,
  parseBackgroundSettings,
} from './schema';

describe('background settings schema', () => {
  it('round-trips defaults through zod', () => {
    const parsed = backgroundSettingsSchema.parse(DEFAULT_BACKGROUND_SETTINGS);
    const again = backgroundSettingsSchema.parse(JSON.parse(JSON.stringify(parsed)));
    expect(again).toEqual(parsed);
  });

  it('rejects invalid hex in custom colours', () => {
    const bad = { ...DEFAULT_BACKGROUND_SETTINGS, customColors: ['#GGG', '#123456', '#ABCDEF'] };
    expect(backgroundSettingsSchema.safeParse(bad).success).toBe(false);
  });

  it('migrates legacy aurora settings without crashing', () => {
    const migrated = parseBackgroundSettings({
      pattern: 'mesh',
      colorMode: 'perSpace',
      motion: 'slow',
      speed: 40,
      intensity: 80,
      blur: 20,
      grain: 8,
      dim: 25,
      solidSurfaces: false,
      customColors: ['#5B8CFF', '#7B6BFF', '#3DDCCE', '#1E293B'],
    });
    expect(migrated.kind).toBe('silk');
    expect(migrated.colorMode).toBe('followSpace');
    expect(migrated.motion).toBe('calm');
    expect(migrated.customColors.length).toBeLessThanOrEqual(3);
  });

  it('falls back to defaults for corrupt stored values', () => {
    expect(parseBackgroundSettings({ kind: 'not-real' })).toEqual(DEFAULT_BACKGROUND_SETTINGS);
  });
});