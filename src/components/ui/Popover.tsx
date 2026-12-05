import { useEffect, useRef, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface PopoverProps {
  open: boolean;
  onClose: () => void;
  anchor?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Popover({ open, onClose, anchor, children, className }: PopoverProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <div className="relative inline-flex" ref={ref}>
      {anchor}
      {open ? (
        <div
          className={cn(
            'glass-panel absolute top-full left-0 z-40 mt-1 min-w-[12rem] rounded-lg border border-line',
            'bg-transparent p-2 shadow-shell',
            className,
          )}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}