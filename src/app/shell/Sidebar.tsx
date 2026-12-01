import { ChevronLeft, Plus, Search, Settings } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { Kbd, Slider } from '@/components/ui';
import { useUiStore } from '@/app/ui-store';
import { cn } from '@/lib/cn';
import {
  PINNED_BY_SPACE,
  SPACES,
  TODAY_BY_SPACE,
  type SpaceId,
} from '@/features/spaces/data';
import { useThemeStore } from '@/theme/store';

const FAVS = [
  { icon: '✎', label: 'Journal', path: '/journal' },
  { icon: '⚭', label: 'Graph', path: '/graph' },
  { icon: '◇', label: 'Board', path: '/today' },
  { icon: '◆', label: 'Razorpay', path: '/notes' },
  { icon: '❏', label: 'Notes', path: '/notes' },
  { icon: '◐', label: 'Theme', path: '/settings/appearance', dot: true },
];

export function Sidebar({
  className,
  onNavigate,
  forceExpanded = false,
}: {
  className?: string;
  onNavigate?: () => void;
  forceExpanded?: boolean;
}) {
  const collapsed = useUiStore((s) => s.sidebarCollapsed) && !forceExpanded;
  const spaceId = useUiStore((s) => s.spaceId);
  const spaceIndex = useUiStore((s) => s.spaceIndex);
  const setSpace = useUiStore((s) => s.setSpace);
  const setCommandOpen = useUiStore((s) => s.setCommandOpen);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const wash = useThemeStore((s) => s.settings.wash);
  const patchSettings = useThemeStore((s) => s.patchSettings);
  const navigate = useNavigate();

  const afterNav = () => onNavigate?.();

  if (collapsed) {
    return (
      <aside className={cn('hidden min-h-0 md:flex md:flex-col md:items-center md:py-3', className)}>
        <button
          type="button"
          onClick={toggleSidebar}
          className="rounded-md p-2 text-tx-3 hover:bg-tx/10 hover:text-tx"
          aria-label="Expand sidebar"
        >
          <ChevronLeft className="size-4 rotate-180" />
        </button>
      </aside>
    );
  }

  const pinned = PINNED_BY_SPACE[spaceId as SpaceId];
  const today = TODAY_BY_SPACE[spaceId as SpaceId];

  return (
    <aside
      className={cn(
        'flex min-h-0 flex-col gap-[calc(0.85rem*var(--d))] rounded-shell p-3 px-2.5 transition-colors duration-350',
        className ?? 'hidden md:flex',
      )}
      style={{
        background: `color-mix(in srgb, var(--ac) var(--wash), var(--sb))`,
      }}
    >
      <div className="flex items-center gap-2 px-1">
        <span className="grid size-[1.4rem] place-items-center rounded-md bg-accent text-[0.8rem] font-bold text-accent-on">
          C
        </span>
        <b className="font-semibold tracking-tight">Cotidie</b>
        <span className="ml-auto flex gap-0.5">
          <button
            type="button"
            onClick={toggleSidebar}
            className="grid size-[1.7rem] place-items-center rounded-md text-tx-3 hover:bg-tx/10 hover:text-tx"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="size-4" />
          </button>
          <Link
            to="/settings/appearance"
            onClick={afterNav}
            className="grid size-[1.7rem] place-items-center rounded-md text-tx-3 hover:bg-tx/10 hover:text-tx"
            aria-label="Settings"
          >
            <Settings className="size-4" />
          </Link>
        </span>
      </div>

      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        className="flex cursor-pointer items-center gap-2 rounded-[0.7rem] bg-tx/[0.07] px-3 py-2.5 text-left text-[0.84rem] text-tx-3"
      >
        <Search className="size-4 shrink-0" aria-hidden />
        <span className="flex-1">Search or type a command</span>
        <Kbd className="ml-auto">⌘K</Kbd>
      </button>

      <div className="grid grid-cols-3 gap-1.5">
        {FAVS.map((f) => (
          <Link
            key={f.label}
            to={f.path}
            onClick={afterNav}
            className="relative grid aspect-[1.4] place-items-center rounded-[0.75rem] bg-tx/[0.07] text-lg text-tx-2 transition-colors hover:bg-tx/[0.12] hover:text-tx"
            title={f.label}
          >
            <span aria-hidden>{f.icon}</span>
            {f.dot ? (
              <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-accent" />
            ) : null}
            <small className="absolute bottom-0.5 text-[0.54rem] text-tx-3">{f.label}</small>
          </Link>
        ))}
      </div>

      <div className="flex items-center justify-between px-2 text-[0.7rem] uppercase tracking-[0.08em] text-tx-3">
        <span>Pinned</span>
      </div>
      <ul className="flex min-h-0 flex-col gap-0.5 overflow-auto [scrollbar-width:none]">
        {pinned.map((item) => (
          <li
            key={item.label}
            className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-[calc(0.45rem*var(--d))] text-[0.84rem] text-tx-2 hover:bg-tx/[0.07]"
          >
            <span className="w-5 shrink-0 text-center">{item.icon}</span>
            <span className="truncate">{item.label}</span>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between px-2 text-[0.7rem] uppercase tracking-[0.08em] text-tx-3">
        <span>Today</span>
        <button type="button" className="normal-case tracking-normal text-tx-3">
          ↓ Clear
        </button>
      </div>
      <ul className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-auto [scrollbar-width:none]">
        {today.map((item) => (
          <li
            key={item.label}
            className={
              item.active
                ? 'flex items-center gap-2.5 rounded-md bg-tx/[0.13] px-2.5 py-[calc(0.45rem*var(--d))] text-[0.84rem] text-tx'
                : 'flex items-center gap-2.5 rounded-md px-2.5 py-[calc(0.45rem*var(--d))] text-[0.84rem] text-tx-2 hover:bg-tx/[0.07]'
            }
          >
            <span className="w-5 shrink-0 text-center">{item.icon}</span>
            <span className="truncate">{item.label}</span>
            <span className="ml-auto font-mono text-[0.68rem] text-tx-3">{item.meta}</span>
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-2.5">
        <div
          className="flex items-center gap-2 px-1.5 text-[0.68rem] text-tx-3"
          title="Arc-style colour dial: subtle wash up to 11"
        >
          <span>wash</span>
          <Slider
            min={0}
            max={11}
            step={1}
            value={wash}
            onChange={(e) => patchSettings({ wash: Number(e.target.value) })}
            className="flex-1"
            aria-label="Sidebar wash"
          />
          <span>{wash}</span>
        </div>
        <div className="flex items-center justify-center gap-1 px-1 py-0.5">
          {SPACES.map((sp, j) => (
            <button
              key={sp.id}
              type="button"
              onClick={() => {
                setSpace(j);
                void navigate('/today');
                afterNav();
              }}
              className={
                j === spaceIndex
                  ? 'flex h-[1.9rem] items-center gap-1.5 rounded-full bg-tx/[0.12] px-3 text-[0.74rem] whitespace-nowrap text-tx'
                  : 'flex h-[1.9rem] items-center gap-1.5 rounded-full px-3 text-[0.74rem] whitespace-nowrap text-tx-3'
              }
              title={`${sp.name} · Ctrl+${j + 1}`}
            >
              <span aria-hidden>{sp.icon}</span>
              {j === spaceIndex ? sp.name : null}
            </button>
          ))}
          <button
            type="button"
            className="ml-auto grid size-[1.9rem] place-items-center rounded-full text-tx-3"
            aria-label="New space"
          >
            <Plus className="size-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}