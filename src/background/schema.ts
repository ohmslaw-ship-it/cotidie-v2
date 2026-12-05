import { z } from 'zod';

const hexColor = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Expected #RRGGBB hex color')
  .transform((v) => v.toUpperCase());

export const backgroundKindSchema = z.enum(['silk', 'aurora', 'particles', 'lightRays', 'solid']);
export const backgroundColorModeSchema = z.enum(['followSpace', 'followAccent', 'custom']);
export const backgroundMotionSchema = z.enum(['still', 'calm', 'lively']);

export const backgroundAdvancedSchema = z.object({
  silkScale: z.number().min(0.5).max(3),
  silkNoise: z.number().min(0).max(100),
  particleCount: z.number().min(20).max(200),
  particleSize: z.number().min(0).max(100),
  raySpread: z.number().min(0).max(100),
  rayLength: z.number().min(0).max(100),
  auroraBlend: z.number().min(0).max(100),
});

export type BackgroundAdvanced = z.infer<typeof backgroundAdvancedSchema>;

export const backgroundSettingsSchema = z.object({
  kind: backgroundKindSchema,
  colorMode: backgroundColorModeSchema,
  customColors: z.array(hexColor).min(2).max(3),
  motion: backgroundMotionSchema,
  intensity: z.number().min(0).max(100),
  dim: z.number().min(0).max(60),
  advanced: backgroundAdvancedSchema,
});

export type BackgroundSettings = z.infer<typeof backgroundSettingsSchema>;
export type BackgroundKind = z.infer<typeof backgroundKindSchema>;
export type BackgroundColorMode = z.infer<typeof backgroundColorModeSchema>;
export type BackgroundMotion = z.infer<typeof backgroundMotionSchema>;

export const BACKGROUND_SETTINGS_KEY = 'backgroundAppearance';

export const DEFAULT_BACKGROUND_ADVANCED: BackgroundAdvanced = {
  silkScale: 1.65,
  silkNoise: 12,
  particleCount: 100,
  particleSize: 58,
  raySpread: 71,
  rayLength: 50,
  auroraBlend: 48,
};

export const DEFAULT_BACKGROUND_SETTINGS: BackgroundSettings = {
  kind: 'silk',
  colorMode: 'followSpace',
  customColors: ['#F59E0B', '#FB7185', '#FBBF24'],
  motion: 'calm',
  intensity: 55,
  dim: 30,
  advanced: DEFAULT_BACKGROUND_ADVANCED,
};

const LEGACY_KIND: Record<string, BackgroundKind> = {
  aurora: 'aurora',
  mesh: 'silk',
  waves: 'lightRays',
  nebula: 'particles',
  off: 'solid',
};

function migrateLegacySettings(raw: Record<string, unknown>): Record<string, unknown> {
  const next = { ...raw };

  if (typeof next.pattern === 'string' && next.kind == null) {
    next.kind = LEGACY_KIND[next.pattern] ?? 'silk';
    delete next.pattern;
  }

  if (next.colorMode === 'perSpace') next.colorMode = 'followSpace';
  else if (next.colorMode === 'accent') next.colorMode = 'followAccent';
  else if (
    next.colorMode === 'timeOfDay' ||
    next.colorMode === 'cycle' ||
    next.colorMode === 'preset'
  ) {
    next.colorMode = 'followSpace';
  }

  if (next.motion === 'static') next.motion = 'still';
  else if (next.motion === 'slow') next.motion = 'calm';

  if (Array.isArray(next.customColors)) {
    const colors = (next.customColors as string[])
      .filter((c) => typeof c === 'string' && /^#[0-9A-Fa-f]{6}$/.test(c))
      .map((c) => c.toUpperCase())
      .slice(0, 3);
    if (colors.length >= 2) next.customColors = colors;
    else delete next.customColors;
  }

  if (typeof next.dim !== 'number' && typeof next.dim === 'undefined') {
    next.dim = DEFAULT_BACKGROUND_SETTINGS.dim;
  }

  if (typeof next.intensity !== 'number') {
    const legacy = typeof next.speed === 'number' ? next.speed : undefined;
    next.intensity = legacy ?? DEFAULT_BACKGROUND_SETTINGS.intensity;
  }

  const adv = (next.advanced as Record<string, unknown> | undefined) ?? {};
  next.advanced = {
    silkScale:
      typeof adv.silkScale === 'number'
        ? adv.silkScale
        : typeof next.blur === 'number'
          ? 0.8 + (next.blur / 100) * 1.4
          : DEFAULT_BACKGROUND_ADVANCED.silkScale,
    silkNoise:
      typeof adv.silkNoise === 'number'
        ? adv.silkNoise
        : typeof next.grain === 'number'
          ? next.grain
          : DEFAULT_BACKGROUND_ADVANCED.silkNoise,
    particleCount:
      typeof adv.particleCount === 'number' ? adv.particleCount : DEFAULT_BACKGROUND_ADVANCED.particleCount,
    particleSize:
      typeof adv.particleSize === 'number' ? adv.particleSize : DEFAULT_BACKGROUND_ADVANCED.particleSize,
    raySpread:
      typeof adv.raySpread === 'number' ? adv.raySpread : DEFAULT_BACKGROUND_ADVANCED.raySpread,
    rayLength: typeof adv.rayLength === 'number' ? adv.rayLength : DEFAULT_BACKGROUND_ADVANCED.rayLength,
    auroraBlend:
      typeof adv.auroraBlend === 'number'
        ? adv.auroraBlend
        : typeof next.blur === 'number'
          ? next.blur * 0.6
          : DEFAULT_BACKGROUND_ADVANCED.auroraBlend,
  };

  delete next.speed;
  delete next.blur;
  delete next.grain;
  delete next.solidSurfaces;
  delete next.cycleMinutes;
  delete next.preset;

  return next;
}

export function parseBackgroundSettings(raw: unknown): BackgroundSettings {
  if (raw && typeof raw === 'object') {
    const migrated = migrateLegacySettings(raw as Record<string, unknown>);
    const result = backgroundSettingsSchema.safeParse({
      ...DEFAULT_BACKGROUND_SETTINGS,
      ...migrated,
      advanced: {
        ...DEFAULT_BACKGROUND_ADVANCED,
        ...((migrated.advanced as object) ?? {}),
      },
    });
    if (result.success) return result.data;
  }
  return DEFAULT_BACKGROUND_SETTINGS;
}

export function resetBackgroundSettings(): BackgroundSettings {
  return backgroundSettingsSchema.parse(DEFAULT_BACKGROUND_SETTINGS);
}