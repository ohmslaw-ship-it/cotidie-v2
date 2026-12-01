import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/cn';

export type TileSize = 's' | 'm' | 'l';

export interface TileProps extends HTMLAttributes<HTMLDivElement> {
  size?: TileSize;
  variant?: 'default' | 'accent' | 'inverse';
  header?: ReactNode;
  headerEnd?: ReactNode;
  children: ReactNode;
}

const sizeGrid: Record<TileSize, string> = {
  s: 'col-span-1',
  m: 'col-span-2 max-md:col-span-full',
  l: 'col-span-2 row-span-2 max-md:col-span-full max-md:row-span-1',
};

const variantClass: Record<NonNullable<TileProps['variant']>, string> = {
  default: 'bg-s1 text-tx',
  accent: 'bg-accent text-accent-on',
  inverse: 'bg-inv text-inv-tx',
};

export function Tile({
  size = 's',
  variant = 'default',
  header,
  headerEnd,
  children,
  className,
  ...props
}: TileProps) {
  return (
    <article
      className={cn(
        'flex min-h-0 flex-col overflow-hidden rounded-tile p-[calc(1rem*var(--d))]',
        'transition-[transform,background-color] duration-200 hover:-translate-y-px',
        'motion-reduced:hover:translate-y-0 motion-off:hover:translate-y-0',
        sizeGrid[size],
        variantClass[variant],
        className,
      )}
      {...props}
    >
      {header ? (
        <header
          className={cn(
            'mb-2 flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.07em]',
            variant === 'default' ? 'text-tx-3' : 'opacity-65',
          )}
        >
          <span className="flex-1">{header}</span>
          {headerEnd ? (
            <span className="ml-auto normal-case tracking-normal">{headerEnd}</span>
          ) : null}
        </header>
      ) : null}
      {children}
    </article>
  );
}