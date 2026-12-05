import { LayoutGrid, Network, Pencil, Plus, StickyNote } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import { cn } from '@/lib/cn';

const DENSE = { size: 18, strokeWidth: 1.75 } as const;

const ITEMS = [
  { path: '/today', label: 'Today', Icon: LayoutGrid },
  { path: '/journal', label: 'Journal', Icon: Pencil },
  { path: '__new', label: 'New', Icon: Plus, accent: true },
  { path: '/notes', label: 'Notes', Icon: StickyNote },
  { path: '/graph', label: 'Graph', Icon: Network },
] as const;

export function MobileBottomBar() {
  const location = useLocation();

  return (
    <nav
      className="glass-panel fixed inset-x-4 bottom-4 z-30 flex rounded-shell border border-line bg-transparent p-2 md:hidden"
      aria-label="Main mobile"
      style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
    >
      {ITEMS.map((item) => {
        const on =
          item.path !== '__new' &&
          (item.path === '/today'
            ? location.pathname === '/today'
            : location.pathname.startsWith(item.path));
        if (item.path === '__new') {
          return (
            <button
              key={item.label}
              type="button"
              className="flex flex-1 flex-col items-center gap-1 py-1 text-2xs text-accent"
              aria-label="New"
            >
              <item.Icon {...DENSE} aria-hidden />
              {item.label}
            </button>
          );
        }
        return (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              'flex flex-1 flex-col items-center gap-1 py-1 text-2xs',
              on ? 'text-accent' : 'text-tx-3',
            )}
          >
            <item.Icon {...DENSE} aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}