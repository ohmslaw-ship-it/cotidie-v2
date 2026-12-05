import { useMemo } from 'react';

import { SegmentedControl, Select, Slider, Switch } from '@/components/ui';
import { AuroraFallback } from '@/aurora/AuroraFallback';
import { effectiveBackgroundMotion } from '@/aurora/motion';
import { BACKGROUND_PALETTE_PRESETS } from '@/aurora/presets';
import { useDisplayPalette } from '@/aurora/use-display-palette';
import { useBackgroundStore } from '@/aurora/store';
import type {
  BackgroundColorMode,
  BackgroundMotion,
  BackgroundPattern,
  BackgroundPresetId,
} from '@/aurora/schema';
import { useUiStore } from '@/app/ui-store';
import { useSpace } from '@/data/hooks';

export function BackgroundAppearanceSection() {
  const { settings, patchSettings } = useBackgroundStore();
  const showToast = useUiStore((s) => s.showToast);
  const spaceId = useUiStore((s) => s.spaceId);
  const space = useSpace(spaceId);
  const spaceName = space?.name ?? 'Life';
  const palette = useDisplayPalette(settings, spaceName);
  const motion = effectiveBackgroundMotion(settings);
  const effectiveDim = useBackgroundStore((s) => s.effectiveDim);

  const presetOptions = useMemo(
    () => BACKGROUND_PALETTE_PRESETS.map((p) => ({ value: p.id, label: p.name })),
    [],
  );

  return (
    <section className="border-t border-line py-4">
      <h3 className="text-[0.9rem] font-semibold">Background</h3>
      <p className="mb-3 text-[0.76rem] text-tx-3">
        Aurora canvas behind the shell — glass surfaces show it through.
      </p>

      <div className="relative mb-4 overflow-hidden rounded-[0.9rem] border border-line">
        <MotionPreview pattern={settings.pattern} motion={motion} palette={palette} />
        <div
          className="absolute inset-0 bg-bg"
          style={{ opacity: effectiveDim / 100 }}
          aria-hidden
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-bg/80 to-transparent" />
      </div>

      <SegmentedControl<BackgroundPattern>
        className="mb-3"
        value={settings.pattern}
        options={[
          { value: 'aurora', label: 'Aurora' },
          { value: 'mesh', label: 'Mesh' },
          { value: 'waves', label: 'Waves' },
          { value: 'nebula', label: 'Nebula' },
          { value: 'off', label: 'Off' },
        ]}
        onChange={(pattern) => {
          patchSettings({ pattern });
          showToast(`Background · ${pattern}`);
        }}
      />

      <div className="grid gap-3 py-2 text-[0.84rem]">
        <label className="flex flex-wrap items-center justify-between gap-2">
          <span>Colour mode</span>
          <Select
            value={settings.colorMode}
            onChange={(e) => patchSettings({ colorMode: e.target.value as BackgroundColorMode })}
            aria-label="Background colour mode"
          >
            <option value="perSpace">Per Space</option>
            <option value="accent">Follow accent</option>
            <option value="timeOfDay">Time of day</option>
            <option value="cycle">Cycle</option>
            <option value="preset">Preset</option>
            <option value="custom">Custom</option>
          </Select>
        </label>

        {settings.colorMode === 'preset' ? (
          <label className="flex flex-wrap items-center justify-between gap-2">
            <span>Preset</span>
            <Select
              value={settings.preset}
              onChange={(e) =>
                patchSettings({ preset: e.target.value as BackgroundPresetId })
              }
              aria-label="Background preset"
            >
              {presetOptions.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Select>
          </label>
        ) : null}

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
          </div>
        ) : null}

        {settings.colorMode === 'cycle' ? (
          <SliderRow
            label="Cycle period (minutes)"
            value={settings.cycleMinutes}
            min={5}
            max={180}
            display={`${settings.cycleMinutes}m`}
            onChange={(cycleMinutes) => patchSettings({ cycleMinutes })}
          />
        ) : null}
      </div>

      <SegmentedControl<BackgroundMotion>
        className="mb-3"
        value={settings.motion}
        options={[
          { value: 'static', label: 'Static' },
          { value: 'slow', label: 'Slow' },
          { value: 'lively', label: 'Lively' },
        ]}
        onChange={(motion) => patchSettings({ motion })}
      />

      <SliderRow
        label="Speed"
        value={settings.speed}
        min={0}
        max={100}
        display={`${settings.speed}%`}
        onChange={(speed) => patchSettings({ speed })}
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
        label="Blur"
        value={settings.blur}
        min={0}
        max={100}
        display={`${settings.blur}%`}
        onChange={(blur) => patchSettings({ blur })}
      />
      <SliderRow
        label="Grain"
        value={settings.grain}
        min={0}
        max={100}
        display={`${settings.grain}%`}
        onChange={(grain) => patchSettings({ grain })}
      />
      <SliderRow
        label="Dim behind content"
        value={settings.dim}
        min={0}
        max={60}
        display={`${settings.dim}%`}
        onChange={(dim) => patchSettings({ dim })}
      />

      <div className="mt-2 flex items-center justify-between gap-4 py-2 text-[0.84rem]">
        <span>
          Solid surfaces
          <small className="mt-0.5 block text-[0.72rem] text-tx-3">
            Turn off frosted glass over the background
          </small>
        </span>
        <Switch
          checked={settings.solidSurfaces}
          onCheckedChange={(solidSurfaces) => patchSettings({ solidSurfaces })}
          aria-label="Solid surfaces"
        />
      </div>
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

function MotionPreview({
  pattern,
  motion,
  palette,
}: {
  pattern: BackgroundPattern;
  motion: BackgroundMotion;
  palette: ReturnType<typeof useDisplayPalette>;
}) {
  return (
    <div className="relative h-[10rem] min-[1900px]:h-[12rem]">
      <div className="absolute inset-0 scale-100">
        <AuroraFallback embedded pattern={pattern} motion={motion} palette={palette} />
      </div>
    </div>
  );
}