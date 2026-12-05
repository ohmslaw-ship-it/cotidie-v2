import { z } from 'zod';

const hexColor = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Expected #RRGGBB hex color')
  .transform((v) => v.toUpperCase());

export const backgroundPatternSchema = z.enum(['aurora', 'mesh', 'waves', 'nebula', 'off']);
export const backgroundColorModeSchema = z.enum([
  'accent',
  'perSpace',
  'timeOfDay',
  'cycle',
  'custom',
  'preset',
]);
export const backgroundMotionSchema = z.enum(['static', 'slow', 'lively']);
export const backgroundPresetIdSchema = z.enum([
  'northernLights',
  'sunset',
  'deepOcean',
  'ember',
  'forest',
  'synthwave',
  'monochrome',
]);

export const backgroundSettingsSchema = z.object({
  pattern: backgroundPatternSchema,
  colorMode: backgroundColorModeSchema,
  preset: backgroundPresetIdSchema,
  customColors: z.array(hexColor).min(3).max(5),
  motion: backgroundMotionSchema,
  speed: z.number().min(0).max(100),
  intensity: z.number().min(0).max(100),
  blur: z.number().min(0).max(100),
  grain: z.number().min(0).max(100),
  dim: z.number().min(0).max(60),
  cycleMinutes: z.number().min(5).max(180),
  solidSurfaces: z.boolean(),
});

export type BackgroundSettings = z.infer<typeof backgroundSettingsSchema>;
export type BackgroundPattern = z.infer<typeof backgroundPatternSchema>;
export type BackgroundColorMode = z.infer<typeof backgroundColorModeSchema>;
export type BackgroundMotion = z.infer<typeof backgroundMotionSchema>;
export type BackgroundPresetId = z.infer<typeof backgroundPresetIdSchema>;

export const BACKGROUND_SETTINGS_KEY = 'backgroundAppearance';

export const DEFAULT_BACKGROUND_SETTINGS: BackgroundSettings = {
  pattern: 'mesh',
  colorMode: 'perSpace',
  preset: 'northernLights',
  customColors: ['#5B8CFF', '#7B6BFF', '#3DDCCE', '#1E293B'],
  motion: 'slow',
  speed: 50,
  intensity: 70,
  blur: 35,
  grain: 4,
  dim: 25,
  cycleMinutes: 24,
  solidSurfaces: false,
};

export function parseBackgroundSettings(raw: unknown): BackgroundSettings {
  const result = backgroundSettingsSchema.safeParse(raw);
  if (result.success) return result.data;
  return DEFAULT_BACKGROUND_SETTINGS;
}