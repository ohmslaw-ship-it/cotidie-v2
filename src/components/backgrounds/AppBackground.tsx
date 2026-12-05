import {
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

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

/** Parent for React Bits layers — must have explicit size (not height: auto). */
const LAYER_FILL = 'relative size-full min-h-0 min-w-0 overflow-hidden';

function warnIfCanvasZero(stage: HTMLElement | null, kind: string): void {
  if (!import.meta.env.DEV || !stage) return;
  const canvas = stage.querySelector('canvas');
  if (!canvas) return;
  const { width, height } = canvas;
  if (width === 0 || height === 0) {
    console.warn(
      `[AppBackground] background canvas has zero dimensions (${width}×${height}) for kind="${kind}". ` +
        'Ensure the stage wrapper has explicit height (100dvh).',
    );
  }
}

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
  const stageRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || settings.kind === 'solid') return;

    const check = () => warnIfCanvasZero(stage, settings.kind);
    const raf = requestAnimationFrame(check);
    const ro = new ResizeObserver(() => requestAnimationFrame(check));
    ro.observe(stage);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [settings.kind]);

  const engineRuntime = useMemo(
    () => ({
      lightMode: !dark,
      journalFocused,
    }),
    [dark, journalFocused],
  );

  const silkAuroraRuntime = useMemo(
    () => ({
      ...engineRuntime,
      paused: motion === 'still' || !docVisible,
    }),
    [engineRuntime, motion, docVisible],
  );

  const silkProps = useMemo(
    () => buildSilkProps(settings, palette, motion, silkAuroraRuntime),
    [settings, palette, motion, silkAuroraRuntime],
  );
  const auroraProps = useMemo(
    () => buildAuroraProps(settings, palette, motion, silkAuroraRuntime),
    [settings, palette, motion, silkAuroraRuntime],
  );
  const particlesProps = useMemo(
    () => buildParticlesProps(settings, palette, motion, engineRuntime),
    [settings, palette, motion, engineRuntime],
  );
  const lightRaysProps = useMemo(
    () => buildLightRaysProps(settings, palette, motion, engineRuntime),
    [settings, palette, motion, engineRuntime],
  );

  let layer: ReactNode = null;
  switch (settings.kind) {
    case 'silk':
      layer = <SilkBg {...silkProps} className={LAYER_FILL} />;
      break;
    case 'aurora':
      layer = <AuroraBg {...auroraProps} className={LAYER_FILL} />;
      break;
    case 'particles':
      layer = <ParticlesBg {...particlesProps} className={LAYER_FILL} />;
      break;
    case 'lightRays':
      layer = <LightRaysBg {...lightRaysProps} className={LAYER_FILL} />;
      break;
    case 'solid':
      layer = <SolidBg base={palette.base} className={LAYER_FILL} />;
      break;
    default:
      layer = null;
  }

  const dimOverlay = dark
    ? `rgba(0,0,0,${dim / 100})`
    : `rgba(255,255,255,${dim / 100})`;

  return (
    <div
      id="app-background"
      className="pointer-events-none fixed inset-0 z-0 h-[100dvh] w-[100vw] overflow-hidden"
      style={{ backgroundColor: palette.base }}
      aria-hidden
    >
      <div ref={stageRef} className="absolute inset-0 h-full w-full">
        <Suspense fallback={null}>
          <div key={settings.kind} className="absolute inset-0 size-full">
            {layer}
          </div>
        </Suspense>
      </div>
      <div
        className="absolute inset-0 h-full w-full"
        style={{ backgroundColor: dimOverlay }}
      />
    </div>
  );
}