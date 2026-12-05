import { Suspense, lazy, useMemo, useState } from 'react';

import { useBackgroundStore } from '@/background/store';
import { effectiveBackgroundMotion } from '@/background/motion';
import { useDisplayPalette } from '@/background/use-display-palette';
import { buildAuroraProps, buildLightRaysProps, buildParticlesProps, buildSilkProps } from '@/background/build-props';
import type {
  BackgroundColorMode,
  BackgroundKind,
  BackgroundMotion,
} from '@/background/schema';
import { SegmentedControl, Slider, Select } from '@/components/ui';
import { useUiStore } from '@/app/ui-store';
import { useSpace } from '@/data/hooks';
import { useThemeStore } from '@/theme/store';

const PreviewSilk = lazy(() =>
  import('@/components/backgrounds/Silk').then((m) => ({ default: m.default })),
);
const PreviewAurora = lazy(() =>
  import('@/components/backgrounds/Aurora').then((m) => ({ default: m.default })),
);
const PreviewParticles = lazy(() =>
  import('@/components/backgrounds/Particles').then((m) => ({ default: m.default })),
);
const PreviewLightRays = lazy(() =>
  import('@/components/backgrounds/LightRays').then((m) => ({ default: m.default })),
);

export function BackgroundAppearanceSection() {
  const { settings, patchSettings, resetSettings, effectiveDim } = useBackgroundStore();
  const showToast = useUiStore((s) => s.showToast);
  const spaceId = useUiStore((s) => s.spaceId);
  const space = useSpace(spaceId);
  const spaceName = space?.name ?? 'Life';
  const palette = useDisplayPalette(settings, spaceName);
  const motion = effectiveBackgroundMotion(settings);
  const dark = useThemeStore((s) => s.tokens.dark);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const previewEngine = useMemo(
    () => ({ lightMode: !dark, journalFocused: false }),
    [dark],
  );
  const previewSilkAurora = useMemo(
    () => ({ ...previewEngine, paused: motion === 'still' }),
    [previewEngine, motion],
  );

  const preview = useMemo(() => {
    switch (settings.kind) {
      case 'silk':
        return (
          <PreviewSilk {...buildSilkProps(settings, palette, motion, previewSilkAurora)} className="absolute inset-0" />
        );
      case 'aurora':
        return (
          <PreviewAurora {...buildAuroraProps(settings, palette, motion, previewSilkAurora)} className="absolute inset-0" />
        );
      case 'particles':
        return (
          <PreviewParticles
            {...buildParticlesProps(settings, palette, motion, previewEngine)}
            className="absolute inset-0"
          />
        );
      case 'lightRays':
        return (
          <PreviewLightRays
            {...buildLightRaysProps(settings, palette, motion, previewEngine)}
            className="absolute inset-0"
          />
        );
      case 'solid':
        return <div className="absolute inset-0" style={{ background: palette.base }} />;
      default:
        return null;
    }
  }, [settings, palette, motion, previewEngine, previewSilkAurora]);

  return (
    <section className="border-t border-line py-4">
      <h3 className="text-[0.9rem] font-semibold">Background</h3>
      <p className="mb-3 text-[0.76rem] text-tx-3">
        React Bits canvases behind the shell — frosted surfaces show them through.
      </p>

      <div className="relative mb-4 overflow-hidden rounded-[0.9rem] border border-line">
        <div className="relative h-[10rem] min-[1900px]:h-[12rem]">
          <Suspense fallback={<div className="absolute inset-0 bg-[var(--app-bg-base)]" />}>
            {preview}
          </Suspense>
        </div>
        <div
          className="pointer-events-none absolute inset-0 bg-bg"
          style={{ opacity: effectiveDim / 100 }}
          aria-hidden
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-bg/80 to-transparent" />
      </div>

      <SegmentedControl<BackgroundKind>
        className="mb-3"
        value={settings.kind}
        options={[
          { value: 'silk', label: 'Silk' },
          { value: 'aurora', label: 'Aurora' },
          { value: 'particles', label: 'Particles' },
          { value: 'lightRays', label: 'Light Rays' },
          { value: 'solid', label: 'Solid' },
        ]}
        onChange={(kind) => {
          patchSettings({ kind });
          showToast(`Background · ${kind}`);
        }}
      />

      <div className="grid gap-3 py-2 text-[0.84rem]">
        <label className="flex flex-wrap items-center justify-between gap-2">
          <span>Colours</span>
          <Select
            value={settings.colorMode}
            onChange={(e) => patchSettings({ colorMode: e.target.value as BackgroundColorMode })}
            aria-label="Background colours"
          >
            <option value="followSpace">Follow Space</option>
            <option value="followAccent">Follow accent</option>
            <option value="custom">Custom</option>
          </Select>
        </label>

        {settings.colorMode === 'custom' ? (
          <div className="flex flex-wrap gap-2">
            {settings.customColors.map((c, i) => (
              <label key={i} className="flex items-center gap-1 rounded-md bg-s2 px-2 py-1">
                <input
                  type="color"
                  value={c.toLowerCase()}
                  onChange={(e) => {
                    const customColors = [...settings.customColors];
                    customColors[i] = e.target.value.toUpperCase();
                    patchSettings({ customColors });
                  }}
                  className="size-8 cursor-pointer border-0 bg-transparent p-0"
                  aria-label={`Custom colour ${i + 1}`}
                />
                <span className="font-mono text-[0.68rem] text-tx-3">{c}</span>
              </label>
            ))}
            {settings.customColors.length < 3 ? (
              <button
                type="button"
                className="rounded-md border border-line px-2 py-1 text-[0.76rem] text-tx-2 hover:bg-s2"
                onClick={() =>
                  patchSettings({
                    customColors: [...settings.customColors, '#A78BFA'],
                  })
                }
              >
                + colour
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <SegmentedControl<BackgroundMotion>
        className="mb-3"
        value={settings.motion}
        options={[
          { value: 'still', label: 'Still' },
          { value: 'calm', label: 'Calm' },
          { value: 'lively', label: 'Lively' },
        ]}
        onChange={(m) => patchSettings({ motion: m })}
      />

      <SliderRow
        label="Intensity"
        value={settings.intensity}
        min={0}
        max={100}
        display={`${settings.intensity}%`}
        onChange={(intensity) => patchSettings({ intensity })}
      />
      <SliderRow
        label="Dim behind content"
        value={settings.dim}
        min={0}
        max={60}
        display={`${settings.dim}%`}
        onChange={(dim) => patchSettings({ dim })}
      />

      <details
        className="mt-3"
        open={advancedOpen}
        onToggle={(e) => setAdvancedOpen((e.target as HTMLDetailsElement).open)}
      >
        <summary className="cursor-pointer text-[0.84rem] font-medium text-tx-2 hover:text-tx">
          Advanced
        </summary>
        <div className="space-y-2 pt-2 text-[0.84rem]">
          {settings.kind === 'silk' ? (
            <>
              <SliderRow
                label="Silk scale"
                value={Math.round(settings.advanced.silkScale * 100)}
                min={80}
                max={220}
                display={settings.advanced.silkScale.toFixed(2)}
                onChange={(v) => patchSettings({ advanced: { silkScale: v / 100 } })}
              />
              <SliderRow
                label="Silk noise"
                value={settings.advanced.silkNoise}
                min={0}
                max={100}
                display={`${settings.advanced.silkNoise}%`}
                onChange={(silkNoise) => patchSettings({ advanced: { silkNoise } })}
              />
            </>
          ) : null}
          {settings.kind === 'particles' ? (
            <>
              <SliderRow
                label="Particle count"
                value={settings.advanced.particleCount}
                min={80}
                max={120}
                display={String(settings.advanced.particleCount)}
                onChange={(particleCount) => patchSettings({ advanced: { particleCount } })}
              />
              <SliderRow
                label="Particle size"
                value={settings.advanced.particleSize}
                min={0}
                max={100}
                display={`${settings.advanced.particleSize}%`}
                onChange={(particleSize) => patchSettings({ advanced: { particleSize } })}
              />
            </>
          ) : null}
          {settings.kind === 'lightRays' ? (
            <>
              <SliderRow
                label="Ray spread"
                value={settings.advanced.raySpread}
                min={0}
                max={100}
                display={`${settings.advanced.raySpread}%`}
                onChange={(raySpread) => patchSettings({ advanced: { raySpread } })}
              />
              <SliderRow
                label="Ray length"
                value={settings.advanced.rayLength}
                min={0}
                max={100}
                display={`${settings.advanced.rayLength}%`}
                onChange={(rayLength) => patchSettings({ advanced: { rayLength } })}
              />
            </>
          ) : null}
          {settings.kind === 'aurora' ? (
            <SliderRow
              label="Aurora blend"
              value={settings.advanced.auroraBlend}
              min={0}
              max={100}
              display={`${settings.advanced.auroraBlend}%`}
              onChange={(auroraBlend) => patchSettings({ advanced: { auroraBlend } })}
            />
          ) : null}
          <button
            type="button"
            className="mt-2 text-[0.8rem] text-tx-2 underline hover:text-tx"
            onClick={() => {
              resetSettings();
              showToast('Background reset to defaults');
            }}
          >
            Reset to defaults
          </button>
        </div>
      </details>
    </section>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="grid items-center gap-3 py-1 max-lg:grid-cols-1 lg:grid-cols-[10rem_minmax(0,1fr)_3.5rem]">
      <span>{label}</span>
      <Slider
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
      />
      <span className="text-right font-mono text-[0.7rem] text-tx-3">{display}</span>
    </div>
  );
}