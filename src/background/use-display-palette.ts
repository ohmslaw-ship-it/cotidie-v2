import { useEffect, useRef, useState } from 'react';

import { useThemeStore } from '@/theme/store';

import { lerpPalettes, resolveBackgroundPalette, type ResolvedPalette } from './palette';
import type { BackgroundSettings } from './schema';

const PALETTE_FADE_MS = 600;

export function useDisplayPalette(
  settings: BackgroundSettings,
  spaceName: string,
): ResolvedPalette {
  const themeSettings = useThemeStore((s) => s.settings);
  const themeTokens = useThemeStore((s) => s.tokens);
  const activePreset = useThemeStore((s) => s.activePreset);

  const target = resolveBackgroundPalette(settings, {
    accentHex: themeSettings.accent ?? activePreset.ac,
    dark: themeTokens.dark,
    spaceName,
  });

  const [display, setDisplay] = useState(target);
  const fromRef = useRef(target);
  const startRef = useRef(performance.now());
  const targetKeyRef = useRef('');

  const key = JSON.stringify([settings, spaceName, themeSettings.accent, themeTokens.dark]);

  useEffect(() => {
    if (key === targetKeyRef.current) return;
    targetKeyRef.current = key;
    fromRef.current = display;
    startRef.current = performance.now();

    let raf = 0;
    const step = () => {
      const t = (performance.now() - startRef.current) / PALETTE_FADE_MS;
      const next = t >= 1 ? target : lerpPalettes(fromRef.current, target, t);
      setDisplay(next);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed merge of settings
  }, [key, target]);

  return display;
}