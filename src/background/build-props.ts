import type { SilkProps } from '@/components/backgrounds/Silk';
import type { AuroraProps } from '@/components/backgrounds/Aurora';
import type { ParticlesProps } from '@/components/backgrounds/Particles';
import type { LightRaysProps } from '@/components/backgrounds/LightRays';

import { darkenForSilk, type ResolvedPalette } from './palette';
import { motionSpeedScale } from './motion';
import type { BackgroundMotion, BackgroundSettings } from './schema';

type Motion = BackgroundMotion;

export function backgroundRuntimeScale(
  settings: BackgroundSettings,
  motion: Motion,
  journalFocused: boolean,
): number {
  let scale = motionSpeedScale(motion, settings.intensity);
  if (journalFocused && motion !== 'still') scale *= 0.1;
  return scale;
}

export function buildSilkProps(
  settings: BackgroundSettings,
  palette: ResolvedPalette,
  motion: Motion,
  opts: { lightMode: boolean; paused: boolean; journalFocused: boolean },
): SilkProps {
  const speedScale = backgroundRuntimeScale(settings, motion, opts.journalFocused);
  const primary = palette.colors[0] ?? '#7B7481';
  return {
    speed: 5 * 0.4 * speedScale,
    scale: settings.advanced.silkScale,
    color: darkenForSilk(primary),
    sheenColor: palette.colors[1] ?? '#ffffff',
    noiseIntensity: settings.advanced.silkNoise / 100,
    mouseInteraction: false,
    clickRipple: false,
    intro: motion !== 'still',
    lightMode: opts.lightMode,
    paused: opts.paused,
    dpr: 1,
    variation: 0.15,
    wave: 0.65,
    glow: 0.22 * (settings.intensity / 100),
  };
}

export function buildAuroraProps(
  settings: BackgroundSettings,
  palette: ResolvedPalette,
  motion: Motion,
  opts: { lightMode: boolean; paused: boolean; journalFocused: boolean },
): AuroraProps {
  const speedScale = backgroundRuntimeScale(settings, motion, opts.journalFocused);
  const stops = [...palette.colors];
  if (stops.length < 2) stops.push(stops[0]!);
  return {
    colorStops: stops,
    amplitude: 0.55 + (settings.intensity / 100) * 0.35,
    blend: settings.advanced.auroraBlend / 100,
    speed: 0.35 * speedScale,
    height: 0.45,
    scale: 1.1,
    glow: 0.35,
    brightness: 0.75 + (settings.intensity / 100) * 0.2,
    layers: 2,
    direction: 'top',
    mouseInteraction: false,
    intro: motion !== 'still',
    opacity: 0.92,
    lightMode: opts.lightMode,
    paused: opts.paused,
    dpr: 1,
  };
}

export function buildParticlesProps(
  settings: BackgroundSettings,
  palette: ResolvedPalette,
  motion: Motion,
  opts: { lightMode: boolean; paused: boolean; journalFocused: boolean },
): ParticlesProps {
  const speedScale = backgroundRuntimeScale(settings, motion, opts.journalFocused);
  const size = 0.55 + (settings.advanced.particleSize / 100) * 0.9;
  return {
    particleCount: settings.advanced.particleCount,
    particleSpread: 10,
    speed: 0.08 * speedScale,
    particleColors: palette.colors,
    moveParticlesOnHover: false,
    particleHoverFactor: 0,
    alphaParticles: true,
    particleBaseSize: size,
    sizeRandomness: 0.35,
    disableRotation: true,
    pixelRatio: 1,
    shape: 'circle',
    glow: 0.15,
    twinkle: 0.2,
    connections: false,
    drift: 'up',
    driftSpeed: 0.12 * speedScale,
    intro: motion !== 'still',
    opacity: 0.35 + (settings.intensity / 100) * 0.15,
    lightMode: opts.lightMode,
    paused: opts.paused,
  };
}

export function buildLightRaysProps(
  settings: BackgroundSettings,
  palette: ResolvedPalette,
  motion: Motion,
  opts: { lightMode: boolean; paused: boolean; journalFocused: boolean },
): LightRaysProps {
  const speedScale = backgroundRuntimeScale(settings, motion, opts.journalFocused);
  const spread = 0.25 + (settings.advanced.raySpread / 100) * 0.45;
  const length = 0.35 + (settings.advanced.rayLength / 100) * 0.45;
  return {
    raysOrigin: 'top-center',
    raysColor: palette.colors[0] ?? '#ffffff',
    raysSpeed: 0.12 * speedScale,
    lightSpread: spread,
    rayLength: length,
    intensity: 0.25 + (settings.intensity / 100) * 0.35,
    pulsating: motion !== 'still',
    followMouse: false,
    mouseInfluence: 0,
    clickPulse: false,
    intro: motion !== 'still',
    opacity: 0.38 + (settings.intensity / 100) * 0.12,
    lightMode: opts.lightMode,
    maxDevicePixelRatio: 1,
  };
}