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

  it('falls back to defaults for corrupt stored values', () => {
    expect(parseBackgroundSettings({ pattern: 'not-a-pattern' })).toEqual(
      DEFAULT_BACKGROUND_SETTINGS,
    );
  });
});