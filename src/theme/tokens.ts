import { deriveAccent } from './accent-derivation';
import { clamp, H, mixHue } from './color-math';
import type { ThemePreset, ThemeSettings, ThemeTokens } from './types';

export function computeTokens(preset: ThemePreset, settings: ThemeSettings): ThemeTokens {
  const dark = preset.mode === 'dark';
  const warmthFactor = settings.warmth / 50;
  const c = settings.contrast;
  let h = preset.h;
  let s = preset.s;

  if (warmthFactor > 0) {
    h = mixHue(h, 32, warmthFactor * 0.85);
    s += warmthFactor * 14;
  } else if (warmthFactor < 0) {
    h = mixHue(h, 218, -warmthFactor * 0.85);
    s += -warmthFactor * 14;
  }
  s = clamp(s, 0, 60);
  const L = preset.L;

  const V: Partial<ThemeTokens> = { dark };

  if (dark) {
    Object.assign(V, {
      bg: H(h, s, L),
      s1: H(h, s, L + 3.6 * c),
      s2: H(h, s, L + 6.6 * c),
      s3: H(h, s * 0.9, L + 11 * c),
      line: H(h, s * 0.9, L + 9.5 * c),
      sb: H(h, s, Math.max(2.5, L - 1.4)),
      tx: H(h, 10, clamp(92 + (c - 1) * 8, 80, 99)),
      tx2: H(h, 7, clamp(65 + (c - 1) * 22, 50, 82)),
      tx3: H(h, 6, clamp(45 + (c - 1) * 18, 34, 62)),
      inv: H(h, Math.min(s * 2 + 6, 30), 93),
      invTx: H(h, 12, 11),
      invTx2: H(h, 7, 40),
      shadow: 'rgba(0,0,0,.5)',
    });
  } else {
    Object.assign(V, {
      bg: H(h, s, L),
      s1: H(h, Math.min(s * 1.3, 60), Math.min(99.5, L + 3.6)),
      s2: H(h, s, L - 3.8 * c),
      s3: H(h, s * 0.9, L - 8.5 * c),
      line: H(h, s * 0.8, L - 9.5 * c),
      sb: H(h, s, L - 5.5),
      tx: H(h, 14, clamp(11 - (c - 1) * 8, 3, 22)),
      tx2: H(h, 9, clamp(35 - (c - 1) * 16, 22, 46)),
      tx3: H(h, 7, clamp(54 - (c - 1) * 16, 40, 64)),
      inv: H(h, Math.min(s, 22), 14),
      invTx: H(h, 10, 95),
      invTx2: H(h, 6, 68),
      shadow: 'rgba(40,30,20,.16)',
    });
  }

  const acHex = settings.accent ?? preset.ac;
  const accent = deriveAccent(acHex, dark);

  const tl = dark ? 68 : 45;
  const ts = dark ? 62 : 60;
  const types = {
    daily: H(40, ts + 10, tl),
    page: H(212, ts + 10, tl),
    person: H(335, ts + 5, tl),
    book: H(265, ts, tl + 2),
    meeting: H(168, ts, tl - 6),
    project: H(95, ts - 10, tl - 4),
    task: H(20, ts + 15, tl),
    place: H(0, ts, tl),
    tag: H(h, 6, dark ? 50 : 62),
  };
  const tags = {
    jobs: H(212, ts + 10, tl),
    pm: H(265, ts, tl),
    portfolio: H(20, ts + 15, tl),
    cotidie: H(168, ts, tl - 6),
    health: H(95, ts - 10, tl - 4),
    reading: H(40, ts + 10, tl),
    family: H(335, ts + 5, tl),
    journal: H(0, ts, tl),
  };

  return {
    bg: V.bg!,
    s1: V.s1!,
    s2: V.s2!,
    s3: V.s3!,
    line: V.line!,
    sb: V.sb!,
    tx: V.tx!,
    tx2: V.tx2!,
    tx3: V.tx3!,
    inv: V.inv!,
    invTx: V.invTx!,
    invTx2: V.invTx2!,
    shadow: V.shadow!,
    dark,
    ...accent,
    types,
    tags,
  };
}