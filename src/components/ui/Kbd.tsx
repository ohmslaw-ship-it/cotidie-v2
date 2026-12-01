import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/cn';

export function Kbd({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLElement> & { children: ReactNode }) {
  return (
    <kbd
      className={cn(
        'rounded border border-line px-1 py-0.5 font-mono text-[0.68rem] text-tx-2',
        className,
      )}
      {...props}
    >
      {children}
    </kbd>
  );
}