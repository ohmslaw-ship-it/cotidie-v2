import { forwardRef, type SelectHTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
    return (
      <select
        ref={ref}
        className={cn(
          'rounded-md border border-line bg-s2 px-2 py-1.5 text-[0.78rem] text-tx',
          'outline-none focus:border-accent',
          className,
        )}
        {...props}
      >
        {children}
      </select>
    );
  },
);