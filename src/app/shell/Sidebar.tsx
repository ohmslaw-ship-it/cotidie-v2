import { BookOpen, ChevronLeft, Check, Circle, Play, Plus, Search, Settings } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import { Kbd, Slider } from '@/components/ui';
import { AppIcon } from '@/components/ui/AppIcon';
import { useUiStore } from '@/app/ui-store';
import { cn } from '@/lib/cn';
import { useAllTasksDueToday, useNotes, useSpaces } from '@/data/hooks';
import { SpaceIconPicker } from '@/features/spaces/SpaceIconPicker';
import { useThemeStore } from '@/theme/store';

const FAVS: {
  icon: string;
  label: string;
  path: string;
  dot?: boolean;
}[] = [
  { icon: 'Pencil', label: 'Journal', path: '/journal' },
  { icon: 'Share2', label: 'Graph', path: '/graph' },
  { icon: 'LayoutGrid', label: 'Board', path: '/today' },
  { icon: 'Briefcase', label: 'Projects', path: '/projects' },
  { icon: 'StickyNote', label: 'Notes', path: '/notes' },
  { icon: 'Database', label: 'Data', path: '/settings/data', dot: true },
];

const DENSE = { size: 16 as const, strokeWidth: 1.75 };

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

  const spaces = useSpaces() ?? [];
  const spaceIds = spaces.map((s) => s.id);
  const notes = useNotes(spaceId) ?? [];
  const pinned = notes.filter((n) => n.pinned).slice(0, 8);
  const todayTasks = useAllTasksDueToday(spaceId) ?? [];
  const visibleToday = todayTasks.slice(0, 6);
  const moreToday = todayTasks.length - visibleToday.length;

  const afterNav = () => onNavigate?.();

  if (collapsed) {
    return (
      <aside className={cn('hidden min-h-0 md:flex md:flex-col md:items-center md:py-3', className)}>
        <button
          type="button"
          onClick={toggleSidebar}
          className="rounded-control p-2 text-tx-3 hover:bg-tx/10 hover:text-tx"
          aria-label="Expand sidebar"
        >
          <ChevronLeft className="size-4 rotate-180" strokeWidth={1.75} />
        </button>
      </aside>
    );
  }

  return (
    <aside
      className={cn(
        'glass-sidebar flex min-h-0 flex-col gap-3 rounded-shell p-3 transition-colors duration-350',
        className ?? 'hidden md:flex',
      )}
      style={{
        background: `color-mix(in srgb, var(--ac) var(--wash), var(--sb))`,
      }}
    >
      <div className="flex items-center gap-2">
        <span className="grid size-[1.4rem] place-items-center rounded-chip bg-accent text-xs font-semibold text-accent-on">
          C
        </span>
        <b className="text-base font-semibold tracking-tight">Cotidie</b>
        <span className="ml-auto flex gap-1">
          <button
            type="button"
            onClick={toggleSidebar}
            className="grid size-[1.7rem] place-items-center rounded-control text-tx-3 hover:bg-tx/10 hover:text-tx"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="size-4" strokeWidth={1.75} />
          </button>
          <Link
            to="/settings/appearance"
            onClick={afterNav}
            className="grid size-[1.7rem] place-items-center rounded-control text-tx-3 hover:bg-tx/10 hover:text-tx"
            aria-label="Settings"
          >
            <Settings {...DENSE} aria-hidden />
          </Link>
        </span>
      </div>

      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        className="text-sidebar-row flex cursor-pointer items-center gap-2 rounded-control bg-tx/[0.07] px-3 py-2.5 text-left text-tx-3 transition-colors hover:bg-tx/[0.12] hover:text-tx-2"
      >
        <Search {...DENSE} className="shrink-0" aria-hidden />
        <span className="flex-1">Search or type a command</span>
        <Kbd className="ml-auto">⌘K</Kbd>
      </button>

      <div className="grid grid-cols-3 gap-2">
        {FAVS.map((f) => (
          <Link
            key={f.label}
            to={f.path}
            onClick={afterNav}
            className="relative grid aspect-[1.4] place-items-center rounded-tile bg-[color:color-mix(in_srgb,var(--tx)_7%,transparent)] text-tx-2 transition-[background,color] duration-200 hover:bg-[color:color-mix(in_srgb,var(--tx)_12%,transparent)] hover:text-tx active:bg-[color:color-mix(in_srgb,var(--tx)_16%,transparent)]"
            title={f.label}
          >
            <AppIcon name={f.icon} size="nav" />
            {f.dot ? (
              <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-accent" />
            ) : null}
            <small className="text-2xs absolute bottom-1 text-tx-3">{f.label}</small>
          </Link>
        ))}
      </div>

      <div className="text-tile-label flex items-center justify-between px-2">
        <span>Pinned</span>
      </div>
      <ul className="flex min-h-0 flex-col gap-1 overflow-auto [scrollbar-width:none]">
        {pinned.length === 0 ? (
          <li className="px-2 py-2 text-sm text-tx-3">No pinned notes yet</li>
        ) : (
          pinned.map((item) => (
            <li key={item.id}>
              <Link
                to={`/notes/${item.id}`}
                onClick={afterNav}
                className="text-sidebar-row flex cursor-pointer items-center gap-2 rounded-control px-2 py-2 text-tx-2 transition-colors hover:bg-tx/[0.07]"
              >
                <BookOpen {...DENSE} className="shrink-0 opacity-70" aria-hidden />
                <span className="truncate">{item.title}</span>
              </Link>
            </li>
          ))
        )}
      </ul>

      <div className="text-tile-label flex items-center justify-between px-2">
        <span>Today</span>
        <span className="text-meta normal-case tracking-normal text-tx-3">
          {todayTasks.length} tasks
        </span>
      </div>
      <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-auto [scrollbar-width:none]">
        {todayTasks.length === 0 ? (
          <li className="px-2 py-2 text-sm text-tx-3">Nothing due today</li>
        ) : (
          <>
            {visibleToday.map((item) => {
              const done = item.status === 'done';
              const nextId = visibleToday.find((t) => t.status !== 'done')?.id;
              const active = !done && item.id === nextId;
              return (
                <li key={item.id}>
                  <Link
                    to="/today"
                    onClick={afterNav}
                    className={cn(
                      'text-sidebar-row flex items-center gap-2 rounded-control px-2 py-2 transition-colors',
                      active
                        ? 'bg-accent-m text-tx ring-2 ring-accent'
                        : 'text-tx-2 hover:bg-tx/[0.07]',
                      done && 'text-tx-3',
                    )}
                  >
                    <span className="grid w-5 shrink-0 place-items-center">
                      {done ? (
                        <Check {...DENSE} aria-hidden />
                      ) : item.status === 'doing' ? (
                        <Play {...DENSE} aria-hidden />
                      ) : (
                        <Circle {...DENSE} aria-hidden />
                      )}
                    </span>
                    <span className={cn('truncate', done && 'line-through')}>{item.title}</span>
                    <span className="text-meta ml-auto font-tabular text-tx-3">
                      {item.dueTime ?? ''}
                    </span>
                  </Link>
                </li>
              );
            })}
            {moreToday > 0 ? (
              <li>
                <Link
                  to="/today"
                  onClick={afterNav}
                  className="text-sidebar-row block rounded-control px-2 py-2 text-tx-3 transition-colors hover:bg-tx/[0.07] hover:text-tx-2"
                >
                  +{moreToday} more
                </Link>
              </li>
            ) : null}
          </>
        )}
      </ul>

      <div className="mt-auto flex flex-col gap-3">
        <div
          className="flex items-center gap-2 px-2 text-xs text-tx-3"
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
          <span className="font-tabular">{wash}</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1 px-1 py-1">
          {spaces.map((sp, j) => (
            <button
              key={sp.id}
              type="button"
              onClick={() => {
                setSpace(j, spaceIds);
                void navigate('/today');
                afterNav();
              }}
              className={
                j === spaceIndex
                  ? 'flex h-8 items-center gap-1.5 rounded-full bg-tx/[0.12] px-3 text-sm whitespace-nowrap text-tx'
                  : 'flex h-8 items-center gap-1.5 rounded-full px-3 text-sm whitespace-nowrap text-tx-3'
              }
              title={`${sp.name} · Ctrl+${j + 1}`}
            >
              <AppIcon name={sp.icon} size="dense" fallbackSpaceName={sp.name} />
              {j === spaceIndex ? sp.name : null}
            </button>
          ))}
          {spaceIndex >= 0 && spaces[spaceIndex] ? (
            <SpaceIconPicker space={spaces[spaceIndex]!} className="ml-1" />
          ) : null}
          <button
            type="button"
            className="ml-auto grid size-8 place-items-center rounded-full text-tx-3"
            aria-label="New space"
          >
            <Plus {...DENSE} aria-hidden />
          </button>
        </div>
      </div>
    </aside>
  );
}