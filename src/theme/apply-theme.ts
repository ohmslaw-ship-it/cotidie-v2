import { DEFAULT_THEME_SETTINGS, getPreset } from './presets';
import type { UiFont } from './types';

const FONT_STACK: Record<UiFont, string> = {
  Onest: "'Onest Variable', 'Onest', system-ui, sans-serif",
  'Inter Tight': "'Inter Tight', system-ui, sans-serif",
  Manrope: "'Manrope', system-ui, sans-serif",
  'Schibsted Grotesk': "'Schibsted Grotesk', system-ui, sans-serif",
  'Instrument Sans': "'Instrument Sans', system-ui, sans-serif",
};
import { saveThemeSettings } from './storage';
import { computeTokens } from './tokens';
import type { ThemePreset, ThemeSettings } from './types';

const DENSITY_SCALE: Record<string, [number, number]> = {
  compact: [0.8, 0.94],
  comfortable: [1, 1],
  roomy: [1.22, 1.05],
};

export function resolveActivePreset(settings: ThemeSettings): ThemePreset {
  if (settings.follow && typeof window !== 'undefined') {
    const dk = window.matchMedia('(prefers-color-scheme: dark)').matches;
    return getPreset(dk ? settings.darkPair : settings.lightPair);
  }
  return getPreset(settings.preset);
}

export function applyThemeToDocument(
  settings: ThemeSettings,
  options?: { persist?: boolean },
): ThemePreset {
  const preset = resolveActivePreset(settings);
  const V = computeTokens(preset, settings);
  const root = document.documentElement;
  const style = root.style;

  const set = (k: string, v: string) => style.setProperty(k, v);

  set('--bg', V.bg);
  set('--s1', V.s1);
  set('--s2', V.s2);
  set('--s3', V.s3);
  set('--line', V.line);
  set('--sb', V.sb);
  set('--tx', V.tx);
  set('--tx2', V.tx2);
  set('--tx3', V.tx3);
  set('--inv', V.inv);
  set('--inv-tx', V.invTx);
  set('--inv-tx2', V.invTx2);
  set('--shadow', V.shadow);
  set('--ac', V.ac);
  set('--ac-h', V.acH);
  set('--ac-m', V.acM);
  set('--ac-on', V.acOn);
  set('--ac-light', V.acLight);
  set('--ac-dark', V.acDark);
  set('--link', V.link);

  for (const [k, v] of Object.entries(V.types)) {
    set(`--t-${k}`, v);
  }
  for (const [k, v] of Object.entries(V.tags)) {
    set(`--g-${k}`, v);
  }

  set('--wash', `${((settings.wash / 11) * 46).toFixed(1)}%`);
  set('--font', `'${settings.font}'`);
  set('--sans', FONT_STACK[settings.font]);

  const density = DENSITY_SCALE[settings.density] ?? DENSITY_SCALE['comfortable']!;
  set('--d', String(density[0]));
  set('--fs', String(density[1]));

  root.classList.toggle('light', !V.dark);

  const osReduce =
    settings.osMotion &&
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.toggle('motion-off', settings.motion === 'off');
  root.classList.toggle(
    'motion-reduced',
    settings.motion === 'reduced' || (osReduce && settings.motion === 'on'),
  );

  if (options?.persist !== false) {
    saveThemeSettings(settings);
  }

  return preset;
}

export function listenSystemScheme(onChange: () => void): () => void {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const handler = () => onChange();
  mq.addEventListener('change', handler);
  return () => mq.removeEventListener('change', handler);
}

export { DEFAULT_THEME_SETTINGS };