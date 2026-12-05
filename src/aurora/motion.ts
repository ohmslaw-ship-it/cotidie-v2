import type { BackgroundMotion, BackgroundSettings } from './schema';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function effectiveBackgroundMotion(settings: BackgroundSettings): BackgroundMotion {
  if (prefersReducedMotion()) return 'static';
  return settings.motion;
}

export function motionSpeedMultiplier(motion: BackgroundMotion, speedSlider: number): number {
  const base =
    motion === 'static' ? 0 : motion === 'slow' ? 0.45 : 1.15;
  const speedFactor = 0.35 + (speedSlider / 100) * 1.1;
  return base * speedFactor;
}