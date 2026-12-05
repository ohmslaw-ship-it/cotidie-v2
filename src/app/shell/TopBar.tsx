import { Columns3, LayoutGrid, Network, Rows3, Table } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import { Button, SegmentedControl } from '@/components/ui';
import { AppIcon } from '@/components/ui/AppIcon';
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

const DENSE = { size: 16, strokeWidth: 1.75 } as const;

const VIEWS = [
  { value: 'bento' as const, label: 'Bento', Icon: LayoutGrid },
  { value: 'board' as const, label: 'Board', Icon: Columns3 },
  { value: 'graph' as const, label: 'Graph', Icon: Network },
  { value: 'gallery' as const, label: 'Gallery', Icon: Rows3 },
  { value: 'table' as const, label: 'Table', Icon: Table },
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
  const space = spaceRow ?? { name: 'Life', icon: 'Sun' };
  const sub = formatTitleDate(new Date());

  const showViewSwitcher =
    location.pathname === '/today' || location.pathname === '/projects';

  return (
    <div className="flex shrink-0 flex-col justify-start">
      <MobileTopBar />
      <header className="glass-panel header-accent-glow hidden items-center gap-4 bg-transparent px-0 pb-4 pt-1 md:flex">
        <h1 className="text-page-title whitespace-nowrap">
          <span className="mr-2 inline-flex align-middle">
            <AppIcon name={space.icon} size="nav" fallbackSpaceName={space.name} />
          </span>
          {space.name}{' '}
          <span className="font-normal text-tx-3">· {sub}</span>
        </h1>
        <nav
          className="glass-panel ml-auto inline-flex gap-1 rounded-control bg-transparent p-1"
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
                    ? 'text-seg rounded-control bg-accent-m px-3 py-2 text-tx ring-2 ring-accent'
                    : 'text-seg rounded-control px-3 py-2 text-tx-2 hover:bg-s2 hover:text-tx'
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
        <div className="flex min-w-0 items-center gap-3 px-0 pb-4 md:gap-4">
          <span className="text-crumb hidden shrink-0 sm:inline">
            <span className="text-tx-2">{space.name}</span>
            <span className="text-tx-3"> · Today</span>
          </span>
          <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] md:ml-auto md:flex-none md:overflow-visible">
            <SegmentedControl
              value={viewMode}
              options={VIEWS.map((v) => ({
                value: v.value,
                label: v.label,
                icon: <v.Icon {...DENSE} className="opacity-70" aria-hidden />,
              }))}
              onChange={setViewMode}
              className="glass-panel w-max min-w-full flex-nowrap bg-transparent md:ml-auto md:min-w-0"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}