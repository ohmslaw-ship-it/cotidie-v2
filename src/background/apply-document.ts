import type { ResolvedPalette } from './palette';
import { effectiveDimPercent } from './contrast';
import type { BackgroundSettings } from './schema';

export function applyBackgroundDocument(
  settings: BackgroundSettings,
  palette: ResolvedPalette,
  textHex: string,
): number {
  const root = document.documentElement;
  const dim = effectiveDimPercent(settings.dim, palette, textHex);
  root.style.setProperty('--app-bg-base', palette.base);
  root.style.setProperty('--app-bg-dim', `${dim}%`);
  root.classList.toggle('app-bg-on', settings.kind !== 'solid');
  root.classList.add('glass-on');
  root.classList.remove('glass-solid');
  return dim;
}