import { Menu, Plus, Search, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';

import { AppIcon } from '@/components/ui/AppIcon';
import { useUiStore } from '@/app/ui-store';
import { useSpace } from '@/data/hooks';

const DENSE = { size: 16, strokeWidth: 1.75 } as const;

export function MobileTopBar() {
  const spaceId = useUiStore((s) => s.spaceId);
  const setDrawerOpen = useUiStore((s) => s.setMobileDrawerOpen);
  const setCommandOpen = useUiStore((s) => s.setCommandOpen);
  const spaceRow = useSpace(spaceId);
  const space = spaceRow ?? { name: 'Life', icon: 'Sun' };

  return (
    <div className="glass-panel sticky top-0 z-20 flex flex-wrap items-center gap-2 bg-transparent py-2 md:hidden">
      <span className="grid size-[1.4rem] place-items-center rounded-chip bg-accent text-xs font-semibold text-accent-on">
        C
      </span>
      <AppIcon name={space.icon} size="dense" fallbackSpaceName={space.name} />
      <b className="text-md font-semibold tracking-tight">{space.name}</b>
      <span className="ml-auto flex gap-2">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="grid h-9 min-w-9 place-items-center rounded-control bg-transparent px-2 text-tx-2"
          aria-label="Search"
        >
          <Search {...DENSE} aria-hidden />
        </button>
        <Link
          to="/settings/appearance"
          className="grid h-9 min-w-9 place-items-center rounded-control bg-transparent px-2 text-tx-2"
          aria-label="Settings"
        >
          <Settings {...DENSE} aria-hidden />
        </Link>
        <button
          type="button"
          className="grid h-9 min-w-9 place-items-center rounded-control bg-accent px-2 text-accent-on"
          aria-label="New"
        >
          <Plus {...DENSE} aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="grid h-9 min-w-9 place-items-center rounded-control bg-transparent px-2 text-tx-2"
          aria-label="Open menu"
        >
          <Menu {...DENSE} aria-hidden />
        </button>
      </span>
    </div>
  );
}