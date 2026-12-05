import { effectiveDimPercent } from './contrast';
import type { ResolvedPalette } from './palette';
import type { BackgroundSettings } from './schema';

export function applyBackgroundDocument(
  settings: BackgroundSettings,
  palette: ResolvedPalette,
  textHex: string,
): number {
  const root = document.documentElement;
  const dim = effectiveDimPercent(settings.dim, palette, textHex);
  root.style.setProperty('--aurora-dim', `${dim}%`);
  root.style.setProperty('--aurora-base', palette.base);
  root.classList.toggle('glass-solid', settings.solidSurfaces);
  root.classList.toggle('glass-on', !settings.solidSurfaces && settings.pattern !== 'off');
  root.classList.toggle('aurora-on', settings.pattern !== 'off');
  return dim;
}