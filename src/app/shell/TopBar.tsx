import { Link, useLocation } from 'react-router-dom';

import { Button, SegmentedControl } from '@/components/ui';
import { useUiStore } from '@/app/ui-store';
import { useSpace } from '@/data/hooks';

import { MobileTopBar } from './MobileTopBar';

const NAV = [
  { path: '/today', label: 'Today' },
  { path: '/journal', label: 'Journal' },
  { path: '/projects', label: 'Projects' },
  { path: '/notes', label: 'Notes' },
  { path: '/graph', label: 'Graph' },
] as const;

const VIEWS = [
  { value: 'bento' as const, label: 'Bento', icon: '▦' },
  { value: 'board' as const, label: 'Board', icon: '◇' },
  { value: 'graph' as const, label: 'Graph', icon: '⚭' },
  { value: 'gallery' as const, label: 'Gallery', icon: '▤' },
  { value: 'table' as const, label: 'Table', icon: '☰' },
];

function formatTitleDate(d: Date): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return `${days[d.getDay()]} ${d.getDate()}`;
}

export function TopBar() {
  const location = useLocation();
  const spaceId = useUiStore((s) => s.spaceId);
  const viewMode = useUiStore((s) => s.viewMode);
  const setViewMode = useUiStore((s) => s.setViewMode);
  const spaceRow = useSpace(spaceId);
  const space = spaceRow ?? { name: 'Life', icon: '☼' };
  const sub = formatTitleDate(new Date());

  const showViewSwitcher =
    location.pathname === '/today' || location.pathname === '/projects';

  return (
    <div className="flex shrink-0 flex-col justify-start">
      <MobileTopBar />
      <header className="hidden items-center gap-4 px-2 pb-[calc(0.8rem*var(--d))] pt-1 md:flex">
        <h1 className="text-2xl font-semibold tracking-tight whitespace-nowrap">
          {space.name}{' '}
          <span className="font-normal text-tx-3">· {sub}</span>
        </h1>
        <nav
          className="ml-auto inline-flex gap-0.5 rounded-[0.8rem] bg-s1 p-[0.22rem]"
          aria-label="Main"
        >
          {NAV.map((n) => {
            const on =
              n.path === '/today'
                ? location.pathname === '/today'
                : location.pathname.startsWith(n.path);
            return (
              <Link
                key={n.path}
                to={n.path}
                className={
                  on
                    ? 'rounded-[0.6rem] bg-s3 px-3 py-1.5 text-[0.8rem] text-tx'
                    : 'rounded-[0.6rem] px-3 py-1.5 text-[0.8rem] text-tx-2 hover:text-tx'
                }
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
        <Button type="button" variant="primary" className="shrink-0">
          + New
        </Button>
      </header>

      {showViewSwitcher ? (
        <div className="flex min-w-0 items-center gap-2 px-1 pb-[calc(0.6rem*var(--d))] md:gap-3">
          <span className="hidden shrink-0 text-[0.78rem] text-tx-3 sm:inline">
            <span className="text-tx-2">{space.name}</span>
            <span className="text-tx-3"> · Today</span>
          </span>
          <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] md:ml-auto md:flex-none md:overflow-visible">
            <SegmentedControl
              value={viewMode}
              options={VIEWS.map((v) => ({
                value: v.value,
                label: v.label,
                icon: <span aria-hidden>{v.icon}</span>,
              }))}
              onChange={setViewMode}
              className="w-max min-w-full flex-nowrap md:ml-auto md:min-w-0"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}