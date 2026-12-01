export type ThemeMode = 'dark' | 'light';

export type ThemePresetId =
  | 'graphite'
  | 'ember'
  | 'ink'
  | 'moss'
  | 'plum'
  | 'paper'
  | 'linen'
  | 'mist';

export type Density = 'compact' | 'comfortable' | 'roomy';
export type MotionPref = 'on' | 'reduced' | 'off';

export type UiFont =
  | 'Onest'
  | 'Inter Tight'
  | 'Manrope'
  | 'Schibsted Grotesk'
  | 'Instrument Sans';

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  note: string;
  mode: ThemeMode;
  h: number;
  s: number;
  L: number;
  ac: string;
}

export interface ThemeSettings {
  preset: ThemePresetId;
  accent: string | null;
  warmth: number;
  contrast: number;
  wash: number;
  font: UiFont;
  density: Density;
  motion: MotionPref;
  osMotion: boolean;
  follow: boolean;
  darkPair: ThemePresetId;
  lightPair: ThemePresetId;
}

export interface ThemeTokens {
  bg: string;
  s1: string;
  s2: string;
  s3: string;
  line: string;
  sb: string;
  tx: string;
  tx2: string;
  tx3: string;
  inv: string;
  invTx: string;
  invTx2: string;
  shadow: string;
  ac: string;
  acH: string;
  acM: string;
  acOn: string;
  acLight: string;
  acDark: string;
  link: string;
  dark: boolean;
  types: Record<string, string>;
  tags: Record<string, string>;
}