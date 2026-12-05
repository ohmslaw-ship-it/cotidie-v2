import { describe, expect, it, vi, afterEach } from 'vitest';

import { effectiveBackgroundMotion } from './motion';
import { DEFAULT_BACKGROUND_SETTINGS } from './schema';

describe('background motion', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('forces static when OS prefers reduced motion', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));
    expect(
      effectiveBackgroundMotion({ ...DEFAULT_BACKGROUND_SETTINGS, motion: 'lively' }),
    ).toBe('static');
  });
});