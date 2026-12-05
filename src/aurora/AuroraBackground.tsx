import { useEffect, useRef, useState } from 'react';

import { useUiStore } from '@/app/ui-store';
import { useSpace } from '@/data/hooks';

import { AuroraFallback } from './AuroraFallback';
import { effectiveBackgroundMotion, motionSpeedMultiplier } from './motion';
import { useBackgroundStore } from './store';
import { useDisplayPalette } from './use-display-palette';
import { createWebGLBackgroundRenderer } from './webgl/renderer';

const FRAME_MS = 1000 / 30;

export function AuroraBackground() {
  const settings = useBackgroundStore((s) => s.settings);
  const spaceId = useUiStore((s) => s.spaceId);
  const spaceRow = useSpace(spaceId);
  const spaceName = spaceRow?.name ?? 'Life';
  const dim = useBackgroundStore((s) => s.effectiveDim);
  const setActiveSpaceName = useBackgroundStore((s) => s.setActiveSpaceName);

  const palette = useDisplayPalette(settings, spaceName);

  useEffect(() => {
    setActiveSpaceName(spaceName);
    useBackgroundStore.getState().syncPalette(spaceName);
  }, [spaceName, settings, palette, setActiveSpaceName]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const webglRef = useRef<ReturnType<typeof createWebGLBackgroundRenderer> | null>(null);
  const [webglOk, setWebglOk] = useState(true);
  const motion = effectiveBackgroundMotion(settings);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      webglRef.current = createWebGLBackgroundRenderer(canvas);
      setWebglOk(!!webglRef.current);
    } catch {
      setWebglOk(false);
    }

    return () => {
      webglRef.current?.destroy();
      webglRef.current = null;
    };
  }, []);

  useEffect(() => {
    const renderer = webglRef.current;
    if (!renderer || !webglOk) return;

    const draw = (time: number) => {
      renderer.resize();
      renderer.draw({
        time,
        pattern: settings.pattern,
        intensity: settings.intensity / 100,
        blur: settings.blur / 100,
        grain: settings.grain / 100,
        base: palette.base,
        colors: palette.colors,
      });
    };

    let raf = 0;
    let lastFrame = 0;
    let elapsed = 0;
    let visible = document.visibilityState === 'visible';

    const onVis = () => {
      visible = document.visibilityState === 'visible';
      if (!visible || motion === 'static') draw(0);
    };
    document.addEventListener('visibilitychange', onVis);

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      if (motion === 'static') return;
      if (now - lastFrame < FRAME_MS) return;
      const dt = (now - (lastFrame || now)) * 0.001;
      lastFrame = now;
      elapsed += dt * motionSpeedMultiplier(motion, settings.speed);
      draw(elapsed);
    };

    draw(motion === 'static' ? 0 : elapsed);
    if (motion !== 'static') raf = requestAnimationFrame(loop);

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = () => draw(0);
    mq.addEventListener('change', onMq);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
      mq.removeEventListener('change', onMq);
    };
  }, [
    motion,
    settings.pattern,
    settings.intensity,
    settings.blur,
    settings.grain,
    settings.speed,
    palette,
    webglOk,
  ]);

  const overlay = (
    <div
      className="pointer-events-none fixed inset-0 -z-[9] bg-bg"
      style={{ opacity: dim / 100 }}
      aria-hidden
    />
  );

  if (!webglOk) {
    return (
      <>
        <AuroraFallback pattern={settings.pattern} motion={motion} palette={palette} />
        {overlay}
      </>
    );
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 -z-10 h-full w-full [image-rendering:auto]"
        aria-hidden
      />
      {overlay}
    </>
  );
}