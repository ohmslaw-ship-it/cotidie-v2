import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Card({ className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-tile border border-transparent bg-s1 p-[calc(0.9rem*var(--d))]',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}