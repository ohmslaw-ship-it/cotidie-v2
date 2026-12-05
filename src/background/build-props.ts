import type { SilkProps } from '@/components/backgrounds/Silk';
import type { AuroraProps } from '@/components/backgrounds/Aurora';
import type { ParticlesProps } from '@/components/backgrounds/Particles';
import type { LightRaysProps } from '@/components/backgrounds/LightRays';

import { converter, formatHex } from 'culori';

import { darkenForSilk, type ResolvedPalette } from './palette';

const toOklch = converter('oklch');

/** Particle colours must read above the dimmed base — lighten on dark themes. */
export function particleColorsForPalette(palette: ResolvedPalette, lightMode: boolean): string[] {
  const raw = palette.colors.filter(Boolean).slice(0, 3);
  const seeds = raw.length ? raw : lightMode ? ['#64748B', '#94A3B8'] : ['#F8FAFC', '#E2E8F0'];
  return seeds.map((hex) => {
    const ok = toOklch(hex);
    if (!ok) return hex.toUpperCase();
    const l = lightMode
      ? Math.max(0.35, Math.min(0.62, ok.l ?? 0.5))
      : Math.min(0.92, Math.max(0.62, (ok.l ?? 0.5) + 0.28));
    const c = Math.min(0.22, (ok.c ?? 0.12) * 1.1);
    return (formatHex({ mode: 'oklch', h: ok.h ?? 0, c, l }) ?? hex).toUpperCase();
  });
}

/** Demo uses particleBaseSize 100; shader treats this as a diameter scale, not 0–1. */
export function particleBaseSizeFromSlider(slider0to100: number): number {
  const t = Math.max(0, Math.min(100, slider0to100)) / 100;
  return 72 + t * 48;
}

function logBackgroundProps(kind: string, props: Record<string, unknown>): void {
  if (!import.meta.env.DEV) return;
  console.info(`[cotidie/background] ${kind} props`, props);
}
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

/** Speed-only calm for engines that own their own RAF loop (never skip frames). */
export function engineMotionSpeedScale(
  settings: BackgroundSettings,
  motion: Motion,
  journalFocused: boolean,
): number {
  if (motion === 'still') return 0;
  let scale = motionSpeedScale(motion, settings.intensity);
  if (journalFocused) scale *= 0.12;
  return Math.max(0.04, scale);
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
  opts: { lightMode: boolean; journalFocused: boolean },
): ParticlesProps {
  const speedScale = engineMotionSpeedScale(settings, motion, opts.journalFocused);
  const particleBaseSize = particleBaseSizeFromSlider(settings.advanced.particleSize);
  const sizeRandomness = 1;
  const props: ParticlesProps = {
    particleCount: settings.advanced.particleCount,
    particleSpread: 10,
    speed: 0.05 * speedScale,
    particleColors: particleColorsForPalette(palette, opts.lightMode),
    moveParticlesOnHover: false,
    particleHoverFactor: 0,
    alphaParticles: true,
    particleBaseSize,
    sizeRandomness,
    cameraDistance: 20,
    disableRotation: true,
    pixelRatio: 1,
    shape: 'circle',
    glow: 0.32,
    twinkle: 0.18,
    connections: false,
    clickBurst: false,
    drift: 'up',
    driftSpeed: 0.06 * speedScale,
    intro: motion !== 'still',
    opacity: 0.58 + (settings.intensity / 100) * 0.22,
    lightMode: opts.lightMode,
    paused: motion === 'still',
  };
  logBackgroundProps('Particles', {
    particleBaseSize,
    particleCount: props.particleCount,
    speed: props.speed,
    cameraDistance: props.cameraDistance,
    opacity: props.opacity,
    colors: props.particleColors,
    demoRef: { particleBaseSize: 100, count: 200, spread: 10, speed: 0.1, camera: 20 },
  });
  return props;
}

export function buildLightRaysProps(
  settings: BackgroundSettings,
  palette: ResolvedPalette,
  motion: Motion,
  opts: { lightMode: boolean; journalFocused: boolean },
): LightRaysProps {
  const speedScale = engineMotionSpeedScale(settings, motion, opts.journalFocused);
  const lightSpread = 0.55 + (settings.advanced.raySpread / 100) * 0.35;
  const rayLength = 0.9 + (settings.advanced.rayLength / 100) * 0.6;
  const raysColor = palette.colors[0] ?? (opts.lightMode ? '#94A3B8' : '#F8FAFC');
  const props: LightRaysProps = {
    raysOrigin: 'top-center',
    raysColor,
    raysSpeed: speedScale > 0 ? 0.5 * speedScale : 0,
    lightSpread,
    rayLength,
    rayDensity: 1,
    fadeDistance: 1,
    intensity: 0.42 + (settings.intensity / 100) * 0.38,
    pulsating: false,
    followMouse: false,
    mouseInfluence: 0,
    cursorShadow: false,
    clickPulse: false,
    noiseAmount: 0,
    distortion: 0,
    intro: true,
    opacity: 0.52 + (settings.intensity / 100) * 0.2,
    lightMode: opts.lightMode,
    maxDevicePixelRatio: 1,
    glow: 0.45,
    haze: 0.18,
    atmosphere: 0.8,
  };
  logBackgroundProps('LightRays', {
    raysColor,
    raysSpeed: props.raysSpeed,
    lightSpread,
    rayLength,
    fadeDistance: props.fadeDistance,
    pulsating: props.pulsating,
    demoRef: { raysSpeed: 1, lightSpread: 0.5, rayLength: 3, fadeDistance: 1 },
  });
  return props;
}