import { Database, Moon, Palette, Settings as SettingsIcon, Sun } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { Button, SegmentedControl, Select, Slider, Switch } from '@/components/ui';
import { contrastRatio } from '@/theme/color-math';
import { PRESETS, UI_FONTS } from '@/theme/presets';
import { tokensForPresetPreview, useThemeStore } from '@/theme/store';
import type { Density, MotionPref, ThemePresetId, UiFont } from '@/theme/types';
import { useUiStore } from '@/app/ui-store';
import { BackgroundAppearanceSection } from '@/features/settings/BackgroundAppearanceSection';

function PresetCard({
  presetId,
  selected,
  onSelect,
}: {
  presetId: ThemePresetId;
  selected: boolean;
  onSelect: () => void;
}) {
  const settings = useThemeStore((s) => s.settings);
  const preset = PRESETS.find((p) => p.id === presetId)!;
  const V = tokensForPresetPreview(presetId, settings);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={
        selected
          ? 'rounded-[0.9rem] border-[1.5px] border-accent bg-s2 p-2 text-left transition-transform hover:-translate-y-0.5'
          : 'rounded-[0.9rem] border-[1.5px] border-line bg-s2 p-2 text-left transition-transform hover:-translate-y-0.5'
      }
    >
      <div
        className="relative grid h-[4.4rem] grid-cols-[28%_1fr] gap-1 overflow-hidden rounded-md p-1"
        style={{ background: V.bg }}
      >
        <div
          className="rounded-sm"
          style={{
            background: `color-mix(in srgb, ${V.ac} 12%, ${V.sb})`,
          }}
        />
        <div className="grid grid-rows-2 gap-1">
          <span className="rounded-sm" style={{ background: V.s1 }} />
          <span className="rounded-sm" style={{ background: V.s2 }} />
        </div>
        <em
          className="absolute right-2 bottom-2 size-[1.1rem] rounded-full not-italic"
          style={{ background: V.ac }}
        />
      </div>
      <b className="mt-1.5 flex items-center gap-1.5 px-1 text-sm font-semibold">
        {preset.mode === 'dark' ? (
          <Moon size={16} strokeWidth={1.75} aria-hidden />
        ) : (
          <Sun size={16} strokeWidth={1.75} aria-hidden />
        )}
        {preset.name}
      </b>
      <small className="block px-1 text-xs text-tx-3">{preset.note}</small>
    </button>
  );
}

export function AppearancePage() {
  const { settings, tokens, activePreset, patchSettings, resetToPresetDefaults, copyThemeJson } =
    useThemeStore();
  const showToast = useUiStore((s) => s.showToast);
  const [hexDraft, setHexDraft] = useState('');

  const acHex = (settings.accent ?? activePreset.ac).toUpperCase();

  const contrastPanels = useMemo(() => {
    const c = (name: string, a: string, b: string, min = 4.5) => {
      const ratio = contrastRatio(a, b);
      let label = 'fails';
      if (ratio >= 7) label = 'AAA ✓';
      else if (ratio >= min) label = 'AA ✓';
      else if (ratio >= 3) label = 'AA large only';
      return { name, ratio, label, ok: ratio >= min };
    };
    return [
      c('Text on background', tokens.tx, tokens.bg),
      c('Secondary on tile', tokens.tx2, tokens.s1),
      c('Accent on background', tokens.ac, tokens.bg, 3),
      c('Text on accent', tokens.acOn, tokens.ac),
    ];
  }, [tokens]);

  const pickPreset = (id: ThemePresetId) => {
    const p = PRESETS.find((x) => x.id === id)!;
    patchSettings({
      preset: id,
      accent: null,
      follow: false,
      ...(p.mode === 'dark' ? { darkPair: id } : { lightPair: id }),
    });
    showToast(`Theme · ${p.name}`);
  };

  return (
    <div
      className="grid h-full min-h-0 gap-[calc(0.6rem*var(--d))] p-0.5 lg:grid-cols-[13rem_minmax(0,1fr)_minmax(19rem,25rem)] min-[1900px]:lg:grid-cols-[15rem_minmax(0,1fr)_minmax(24rem,32rem)]"
    >
      <nav className="glass-panel hidden flex-col gap-0.5 rounded-tile bg-s1 p-3 lg:flex">
        <h5 className="px-3 py-2 text-[0.68rem] font-medium uppercase tracking-[0.09em] text-tx-3">
          Settings
        </h5>
        <Link
          to="/settings/appearance"
          className="flex gap-2 rounded-md bg-s2 px-3 py-2 text-[0.84rem] text-tx"
        >
          <Palette size={16} strokeWidth={1.75} aria-hidden /> Appearance
        </Link>
        <Link
          to="/settings/data"
          className="flex gap-2 rounded-md px-3 py-2 text-[0.84rem] text-tx-2 hover:bg-s2"
        >
          <Database size={16} strokeWidth={1.75} className="opacity-70" aria-hidden /> Data
        </Link>
        {['General', 'Spaces', 'Shortcuts', 'Graph & boards'].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => showToast(`${n} settings come in a later phase`)}
            className="flex gap-2 rounded-md px-3 py-2 text-left text-[0.84rem] text-tx-2 hover:bg-s2"
          >
            <SettingsIcon size={16} strokeWidth={1.75} className="opacity-70" aria-hidden /> {n}
          </button>
        ))}
        <p className="mt-auto px-3 py-2 text-xs text-tx-3">Om · local vault</p>
      </nav>

      <div className="glass-panel min-h-0 overflow-auto rounded-tile bg-s1 px-[clamp(1.2rem,2.4vw,2.4rem)] py-[calc(1.4rem*var(--d))]">
        <h2 className="text-2xl font-semibold tracking-tight">Appearance</h2>
        <p className="mb-6 mt-1 text-[0.84rem] text-tx-3">
          Every control restyles the whole app live — sidebar, bento, board and graph all
          read the same CSS variables.
        </p>

        <section className="border-t border-line py-4">
          <h3 className="text-[0.9rem] font-semibold">Theme</h3>
          <p className="mb-3 text-[0.76rem] text-tx-3">
            Eight full presets, each with its own tuned accent.
          </p>
          <div className="grid grid-cols-2 gap-2 min-[1300px]:grid-cols-4">
            {PRESETS.map((p) => (
              <PresetCard
                key={p.id}
                presetId={p.id}
                selected={activePreset.id === p.id && !settings.follow}
                onSelect={() => pickPreset(p.id)}
              />
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between gap-4 py-2 text-[0.84rem]">
            <span>
              Follow system light / dark
              <small className="mt-0.5 block text-[0.72rem] text-tx-3">
                Switches between the two presets below when your OS does
              </small>
            </span>
            <Switch
              checked={settings.follow}
              onCheckedChange={(follow) => patchSettings({ follow })}
              aria-label="Follow system theme"
            />
          </div>
          <div className="flex items-center justify-between gap-4 py-2 text-[0.84rem]">
            <span>
              System pair
              <small className="mt-0.5 block text-[0.72rem] text-tx-3">
                Dark preset · light preset
              </small>
            </span>
            <span className="flex gap-2">
              <Select
                value={settings.darkPair}
                onChange={(e) =>
                  patchSettings({ darkPair: e.target.value as ThemePresetId })
                }
                aria-label="Dark preset"
              >
                {PRESETS.filter((p) => p.mode === 'dark').map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
              <Select
                value={settings.lightPair}
                onChange={(e) =>
                  patchSettings({ lightPair: e.target.value as ThemePresetId })
                }
                aria-label="Light preset"
              >
                {PRESETS.filter((p) => p.mode === 'light').map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </span>
          </div>
        </section>

        <section className="border-t border-line py-4">
          <h3 className="text-[0.9rem] font-semibold">Accent</h3>
          <p className="mb-3 text-[0.76rem] text-tx-3">
            Pick any colour. Hover, muted, on-accent text and the light/dark variants are
            derived automatically.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                title={`${p.name} accent`}
                onClick={() => patchSettings({ accent: p.ac })}
                className={
                  settings.accent?.toUpperCase() === p.ac
                    ? 'size-[1.9rem] rounded-full border-2 border-tx'
                    : 'size-[1.9rem] rounded-full border-2 border-transparent'
                }
                style={{ background: p.ac }}
              />
            ))}
            <button
              type="button"
              title="Use the preset’s tuned accent"
              onClick={() => patchSettings({ accent: null })}
              className="size-[1.9rem] rounded-full border-2 border-transparent bg-s3"
            />
            <label className="ml-1 flex items-center gap-2 rounded-[0.7rem] bg-s2 px-1 py-1">
              <input
                type="color"
                value={acHex.toLowerCase()}
                onChange={(e) => patchSettings({ accent: e.target.value.toUpperCase() })}
                className="size-8 cursor-pointer border-0 bg-transparent p-0"
                aria-label="Accent color picker"
              />
              <input
                type="text"
                value={hexDraft || acHex}
                maxLength={7}
                spellCheck={false}
                onChange={(e) => {
                  setHexDraft(e.target.value.toUpperCase());
                  if (/^#[0-9A-F]{6}$/i.test(e.target.value)) {
                    patchSettings({ accent: e.target.value.toUpperCase() });
                  }
                }}
                onBlur={() => setHexDraft('')}
                className="w-24 border-0 bg-transparent font-mono text-[0.78rem] outline-none"
                aria-label="Accent hex"
              />
            </label>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2 min-[900px]:grid-cols-7">
            {[
              ['Accent', tokens.ac, tokens.acOn],
              ['Hover', tokens.acH, tokens.acOn],
              ['Muted', tokens.acM, tokens.ac],
              ['On-accent', tokens.acOn, tokens.ac],
              ['Light var.', tokens.acLight, '#fff'],
              ['Dark var.', tokens.acDark, '#111'],
              ['Link', tokens.link, tokens.bg],
            ].map(([name, bg, fg]) => (
              <div key={String(name)} className="overflow-hidden rounded-md border border-line text-[0.68rem] text-tx-3">
                <span
                  className="grid h-9 place-items-center text-[0.72rem] font-semibold"
                  style={{ background: String(bg), color: String(fg) }}
                >
                  Aa
                </span>
                <p className="p-1.5 leading-tight">
                  {name}
                  <b className="block font-mono text-[0.6rem] font-medium text-tx-2">
                    {String(bg).startsWith('#') ? bg : 'derived'}
                  </b>
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-line py-4">
          <h3 className="text-[0.9rem] font-semibold">Surfaces</h3>
          <p className="mb-3 text-[0.76rem] text-tx-3">Nudge the preset without leaving it.</p>
          <SurfaceRow
            label="Surface warmth"
            value={settings.warmth}
            display={`${settings.warmth > 0 ? '+' : ''}${settings.warmth}`}
            min={-50}
            max={50}
            ends={['cool', 'neutral', 'warm']}
            onChange={(v) => patchSettings({ warmth: v })}
          />
          <SurfaceRow
            label="Contrast"
            value={Math.round(settings.contrast * 100)}
            display={`${Math.round(settings.contrast * 100)}%`}
            min={70}
            max={140}
            ends={['soft', 'default', 'crisp']}
            onChange={(v) => patchSettings({ contrast: v / 100 })}
          />
          <SurfaceRow
            label="Sidebar wash"
            value={settings.wash}
            display={settings.wash === 11 ? '11 🔥' : String(settings.wash)}
            min={0}
            max={11}
            ends={['off', '', '11']}
            onChange={(v) => patchSettings({ wash: v })}
          />
        </section>

        <section className="border-t border-line py-4">
          <h3 className="text-[0.9rem] font-semibold">Typography</h3>
          <p className="mb-3 text-[0.76rem] text-tx-3">
            Interface font. Journal and notes follow it; numbers stay in JetBrains Mono.
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 min-[1300px]:grid-cols-5">
            {UI_FONTS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => patchSettings({ font: f as UiFont })}
                className={
                  settings.font === f
                    ? 'rounded-[0.8rem] border-[1.5px] border-accent bg-s2 px-3 py-3 text-left'
                    : 'rounded-[0.8rem] border-[1.5px] border-line bg-s2 px-3 py-3 text-left'
                }
                style={{ fontFamily: `'${f}'` }}
              >
                <b className="block text-2xl font-semibold tracking-tight">Aa</b>
                <small className="mt-1 block truncate text-[0.68rem] text-tx-3">{f}</small>
              </button>
            ))}
          </div>
        </section>

        <section className="border-t border-line py-4">
          <h3 className="text-[0.9rem] font-semibold">Density</h3>
          <p className="mb-3 text-[0.76rem] text-tx-3">Spacing for tiles, lists and tables.</p>
          <SegmentedControl<Density>
            value={settings.density}
            options={(['compact', 'comfortable', 'roomy'] as const).map((v) => ({
              value: v,
              label: v[0]!.toUpperCase() + v.slice(1),
            }))}
            onChange={(density) => patchSettings({ density })}
          />
        </section>

        <BackgroundAppearanceSection />

        <section className="border-t border-line py-4">
          <h3 className="text-[0.9rem] font-semibold">Motion</h3>
          <p className="mb-3 text-[0.76rem] text-tx-3">
            Space slides, graph settling and board transitions.
          </p>
          <SegmentedControl<MotionPref>
            value={settings.motion}
            options={[
              { value: 'on', label: 'On' },
              { value: 'reduced', label: 'Reduced' },
              { value: 'off', label: 'Off' },
            ]}
            onChange={(motion) => patchSettings({ motion })}
          />
          <div className="mt-2 flex items-center justify-between gap-4 py-2 text-[0.84rem]">
            <span>
              Respect OS “reduce motion”
              <small className="mt-0.5 block text-[0.72rem] text-tx-3">
                When the OS asks, use Reduced even if this is On
              </small>
            </span>
            <Switch
              checked={settings.osMotion}
              onCheckedChange={(osMotion) => patchSettings({ osMotion })}
              aria-label="Respect OS reduced motion"
            />
          </div>
        </section>
      </div>

      <aside className="glass-panel flex min-h-0 flex-col gap-3 overflow-auto rounded-tile bg-s1 p-4">
        <h4 className="text-[0.7rem] font-medium uppercase tracking-[0.08em] text-tx-3">
          Live preview
        </h4>
        <PreviewPanel />
        <h4 className="text-[0.7rem] font-medium uppercase tracking-[0.08em] text-tx-3">
          Contrast · WCAG
        </h4>
        <div className="grid grid-cols-2 gap-2">
          {contrastPanels.map((p) => (
            <div key={p.name} className="rounded-[0.7rem] bg-s2 p-2.5 text-[0.72rem] text-tx-3">
              {p.name}
              <b className="block font-mono text-[0.95rem] font-medium text-tx">
                {p.ratio.toFixed(1)}:1
              </b>
              <span className={p.ok ? 'text-[var(--t-project)]' : 'text-accent'}>{p.label}</span>
            </div>
          ))}
        </div>
        <h4 className="text-[0.7rem] font-medium uppercase tracking-[0.08em] text-tx-3">Tokens</h4>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-[0.66rem] text-tx-3">
          <dt>preset</dt>
          <dd className="text-tx-2">
            {activePreset.name}
            {settings.follow ? ' (system)' : ''}
          </dd>
          <dt>--bg</dt>
          <dd className="text-tx-2">{tokens.bg}</dd>
          <dt>--tx</dt>
          <dd className="text-tx-2">{tokens.tx}</dd>
          <dt>--ac</dt>
          <dd className="text-tx-2">{tokens.ac}</dd>
          <dt>--font</dt>
          <dd className="text-tx-2">{settings.font}</dd>
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => resetToPresetDefaults()}>
            ↺ Reset to preset
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              void copyThemeJson().then(() => showToast('Copied theme JSON'));
            }}
          >
            Copy theme JSON
          </Button>
        </div>
      </aside>
    </div>
  );
}

function SurfaceRow({
  label,
  value,
  display,
  min,
  max,
  ends,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  ends: [string, string, string];
  onChange: (v: number) => void;
}) {
  return (
    <div className="grid items-center gap-4 py-2 text-[0.84rem] max-lg:grid-cols-1 lg:grid-cols-[10rem_minmax(0,1fr)_4.5rem]">
      <span>{label}</span>
      <div>
        <Slider
          min={min}
          max={max}
          step={1}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={label}
        />
        <div className="mt-0.5 flex justify-between text-[0.68rem] text-tx-3">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
          <span>{ends[2]}</span>
        </div>
      </div>
      <span className="text-right font-mono text-[0.7rem] text-tx-3 lg:text-right">{display}</span>
    </div>
  );
}

function PreviewPanel() {
  return (
    <div
      className="grid h-[15rem] grid-cols-[30%_1fr] gap-2 rounded-[0.9rem] bg-bg p-2 min-[1900px]:h-[20rem]"
      style={{
        background: 'var(--bg)',
      }}
    >
      <div
        className="flex flex-col gap-1 rounded-md p-2"
        style={{ background: `color-mix(in srgb, var(--ac) var(--wash), var(--sb))` }}
      >
        <i className="h-1.5 rounded-sm bg-tx/[0.22] not-italic" />
        <i className="h-1.5 rounded-sm bg-tx/[0.12] not-italic" />
        <i className="mt-auto h-1.5 w-2/5 rounded-sm bg-tx/[0.12] not-italic" />
      </div>
      <div className="grid grid-cols-2 grid-rows-2 gap-2">
        <div className="flex flex-col rounded-md bg-s1 p-2 text-[0.68rem] text-tx-3">
          <span>Journal</span>
          <b className="text-lg font-semibold tracking-tight text-tx">412</b>
          words today
        </div>
        <div className="flex flex-col rounded-md bg-accent p-2 text-[0.68rem] text-accent-on">
          <span>Streak</span>
          <b className="text-lg font-semibold">41d</b>
        </div>
        <div className="rounded-md bg-s1 p-2 text-[0.68rem] text-tx-3">Graph preview</div>
        <div className="flex flex-col rounded-md bg-s1 p-2">
          <button type="button" className="mt-auto h-6 self-start px-2 text-[0.6rem]">
            Primary
          </button>
        </div>
      </div>
    </div>
  );
}