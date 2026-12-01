import { Menu, Search, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useUiStore } from '@/app/ui-store';
import { useSpace } from '@/data/hooks';

export function MobileTopBar() {
  const spaceId = useUiStore((s) => s.spaceId);
  const setDrawerOpen = useUiStore((s) => s.setMobileDrawerOpen);
  const setCommandOpen = useUiStore((s) => s.setCommandOpen);
  const spaceRow = useSpace(spaceId);
  const space = spaceRow ?? { name: 'Life', icon: '☼' };

  return (
    <div className="sticky top-0 z-20 flex flex-wrap items-center gap-2 bg-bg px-0.5 py-2.5 md:hidden">
      <span className="grid size-[1.4rem] place-items-center rounded-md bg-accent text-[0.8rem] font-bold text-accent-on">
        C
      </span>
      <b className="text-[1.1rem] font-semibold tracking-tight">{space.name}</b>
      <span className="ml-auto flex gap-1.5">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="grid h-[2.2rem] min-w-[2.2rem] place-items-center rounded-[0.7rem] bg-s1 px-2.5 text-tx-2"
          aria-label="Search"
        >
          <Search className="size-4" />
        </button>
        <Link
          to="/settings/appearance"
          className="grid h-[2.2rem] min-w-[2.2rem] place-items-center rounded-[0.7rem] bg-s1 px-2.5 text-tx-2"
          aria-label="Settings"
        >
          <Settings className="size-4" />
        </Link>
        <button
          type="button"
          className="grid h-[2.2rem] min-w-[2.2rem] place-items-center rounded-[0.7rem] bg-accent px-2.5 text-accent-on"
          aria-label="New"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="grid h-[2.2rem] min-w-[2.2rem] place-items-center rounded-[0.7rem] bg-s1 px-2.5 text-tx-2"
          aria-label="Open menu"
        >
          <Menu className="size-4" />
        </button>
      </span>
    </div>
  );
}