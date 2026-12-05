import type { BackgroundMotion, BackgroundSettings } from './schema';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function effectiveBackgroundMotion(settings: BackgroundSettings): BackgroundMotion {
  if (prefersReducedMotion()) return 'still';
  return settings.motion;
}

export function motionSpeedScale(motion: BackgroundMotion, intensity: number): number {
  const base = motion === 'still' ? 0 : motion === 'calm' ? 0.42 : 1.1;
  const intensityFactor = 0.35 + (intensity / 100) * 0.85;
  return base * intensityFactor;
}