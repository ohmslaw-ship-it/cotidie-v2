import { useState } from 'react';

import { AppIcon } from '@/components/ui/AppIcon';
import { Popover } from '@/components/ui/Popover';
import { spacesRepo } from '@/data/repos/spaces';
import type { Space } from '@/data/types';
import { cn } from '@/lib/cn';
import { SPACE_PICKER_ICONS, type IconName } from '@/lib/icons';

type Props = {
  space: Space;
  onUpdated?: () => void;
  className?: string;
};

export function SpaceIconPicker({ space, onUpdated, className }: Props) {
  const [open, setOpen] = useState(false);

  const pick = (icon: IconName) => {
    void spacesRepo.update(space.id, { icon }).then(() => {
      setOpen(false);
      onUpdated?.();
    });
  };

  return (
    <Popover
      open={open}
      onClose={() => setOpen(false)}
      anchor={
        <button
          type="button"
          className={cn(
            'grid size-7 place-items-center rounded-chip text-tx-2 hover:bg-tx/10 hover:text-tx',
            className,
          )}
          aria-label={`Change icon for ${space.name}`}
          title={`Icon for ${space.name}`}
          onClick={() => setOpen((v) => !v)}
        >
          <AppIcon name={space.icon} size="dense" fallbackSpaceName={space.name} />
        </button>
      }
    >
      <div className="grid w-56 grid-cols-4 gap-1 p-2">
        {SPACE_PICKER_ICONS.map((icon) => (
          <button
            key={icon}
            type="button"
            className={cn(
              'grid h-10 place-items-center rounded-control hover:bg-s3',
              space.icon === icon && 'bg-accent-m ring-2 ring-accent',
            )}
            aria-label={icon}
            onClick={() => pick(icon)}
          >
            <AppIcon name={icon} size="dense" />
          </button>
        ))}
      </div>
    </Popover>
  );
}