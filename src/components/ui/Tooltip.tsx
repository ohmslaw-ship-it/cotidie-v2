import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface TooltipProps extends HTMLAttributes<HTMLSpanElement> {
  tip: string;
  children: ReactNode;
}

export function Tooltip({ tip, children, className, ...props }: TooltipProps) {
  return (
    <span className={cn('group relative inline-flex', className)} {...props}>
      {children}
      <span
        role="tooltip"
        className={cn(
          'pointer-events-none absolute bottom-full left-1/2 z-50 mb-1 -translate-x-1/2',
          'rounded bg-s3 px-2 py-1 text-[0.72rem] whitespace-nowrap text-tx opacity-0',
          'transition-opacity group-hover:opacity-100 group-focus-within:opacity-100',
          'motion-off:transition-none motion-reduced:transition-none',
        )}
      >
        {tip}
      </span>
    </span>
  );
}