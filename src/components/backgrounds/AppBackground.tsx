import { Suspense, lazy, useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  buildAuroraProps,
  buildLightRaysProps,
  buildParticlesProps,
  buildSilkProps,
} from '@/background/build-props';
import { effectiveBackgroundMotion } from '@/background/motion';
import { useBackgroundStore } from '@/background/store';
import { useDisplayPalette } from '@/background/use-display-palette';
import { useUiStore } from '@/app/ui-store';
import { useSpace } from '@/data/hooks';
import { useThemeStore } from '@/theme/store';

const SilkBg = lazy(() =>
  import('@/components/backgrounds/Silk').then((m) => ({ default: m.default })),
);
const AuroraBg = lazy(() =>
  import('@/components/backgrounds/Aurora').then((m) => ({ default: m.default })),
);
const ParticlesBg = lazy(() =>
  import('@/components/backgrounds/Particles').then((m) => ({ default: m.default })),
);
const LightRaysBg = lazy(() =>
  import('@/components/backgrounds/LightRays').then((m) => ({ default: m.default })),
);
const SolidBg = lazy(() =>
  import('@/components/backgrounds/SolidBackground').then((m) => ({ default: m.SolidBackground })),
);

const shellClass = 'pointer-events-none fixed inset-0 -z-20 h-full w-full';

export function AppBackground() {
  const settings = useBackgroundStore((s) => s.settings);
  const dim = useBackgroundStore((s) => s.effectiveDim);
  const journalFocused = useBackgroundStore((s) => s.journalEditorFocused);
  const setActiveSpaceName = useBackgroundStore((s) => s.setActiveSpaceName);
  const syncPalette = useBackgroundStore((s) => s.syncPalette);

  const spaceId = useUiStore((s) => s.spaceId);
  const spaceRow = useSpace(spaceId);
  const spaceName = spaceRow?.name ?? 'Life';
  const dark = useThemeStore((s) => s.tokens.dark);

  const palette = useDisplayPalette(settings, spaceName);
  const motion = effectiveBackgroundMotion(settings);

  const [docVisible, setDocVisible] = useState(
    typeof document === 'undefined' ? true : document.visibilityState === 'visible',
  );

  useEffect(() => {
    setActiveSpaceName(spaceName);
    syncPalette(spaceName);
  }, [spaceName, setActiveSpaceName, syncPalette]);

  useEffect(() => {
    const onVis = () => setDocVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const paused = motion === 'still' || !docVisible;
  const runtime = useMemo(
    () => ({
      lightMode: !dark,
      paused,
      journalFocused,
    }),
    [dark, paused, journalFocused],
  );

  const silkProps = useMemo(
    () => buildSilkProps(settings, palette, motion, runtime),
    [settings, palette, motion, runtime],
  );
  const auroraProps = useMemo(
    () => buildAuroraProps(settings, palette, motion, runtime),
    [settings, palette, motion, runtime],
  );
  const particlesProps = useMemo(
    () => buildParticlesProps(settings, palette, motion, runtime),
    [settings, palette, motion, runtime],
  );
  const lightRaysProps = useMemo(
    () => buildLightRaysProps(settings, palette, motion, runtime),
    [settings, palette, motion, runtime],
  );

  let layer: ReactNode = null;
  switch (settings.kind) {
    case 'silk':
      layer = <SilkBg {...silkProps} className={shellClass} />;
      break;
    case 'aurora':
      layer = <AuroraBg {...auroraProps} className={shellClass} />;
      break;
    case 'particles':
      layer = <ParticlesBg {...particlesProps} className={shellClass} />;
      break;
    case 'lightRays':
      layer = <LightRaysBg {...lightRaysProps} className={shellClass} />;
      break;
    case 'solid':
      layer = <SolidBg base={palette.base} className={shellClass} />;
      break;
    default:
      layer = null;
  }

  return (
    <>
      <Suspense fallback={<div className={shellClass} style={{ background: palette.base }} />}>
        {layer}
      </Suspense>
      <div
        className="pointer-events-none fixed inset-0 -z-10 bg-bg"
        style={{ opacity: dim / 100 }}
        aria-hidden
      />
    </>
  );
}