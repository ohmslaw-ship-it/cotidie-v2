import { Link, useLocation } from 'react-router-dom';

import { cn } from '@/lib/cn';

const ITEMS = [
  { path: '/today', label: 'Today', icon: '▦' },
  { path: '/journal', label: 'Journal', icon: '✎' },
  { path: '__new', label: 'New', icon: '+', accent: true },
  { path: '/notes', label: 'Notes', icon: '❏' },
  { path: '/graph', label: 'Graph', icon: '⚭' },
] as const;

export function MobileBottomBar() {
  const location = useLocation();

  return (
    <nav
      className="fixed inset-x-2.5 bottom-2.5 z-30 flex rounded-shell border border-line bg-s2/95 p-1.5 backdrop-blur-md md:hidden"
      aria-label="Main mobile"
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
              className="flex flex-1 flex-col items-center gap-0.5 py-1 text-[0.68rem] text-accent"
              aria-label="New"
            >
              <span className="text-base leading-none">{item.icon}</span>
              {item.label}
            </button>
          );
        }
        return (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              'flex flex-1 flex-col items-center gap-0.5 py-1 text-[0.68rem]',
              on ? 'text-accent' : 'text-tx-3',
            )}
          >
            <span className="text-base leading-none">{item.icon}</span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}