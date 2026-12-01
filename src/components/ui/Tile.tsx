import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/cn';

export type TileSize = 's' | 'm' | 'l';

export type TileVariant = 'default' | 'accent' | 'emphasis' | 'inverse';

export interface TileProps extends HTMLAttributes<HTMLDivElement> {
  size?: TileSize;
  variant?: TileVariant;
  header?: ReactNode;
  headerEnd?: ReactNode;
  children: ReactNode;
  /** Extra spans used at 6-column breakpoints (mock “wide” tiles). */
  wide?: boolean;
}

const sizeGrid: Record<TileSize, string> = {
  s: 'col-span-1',
  m: 'col-span-2 max-md:col-span-full',
  l: 'col-span-2 row-span-2 max-md:col-span-full max-md:row-span-1 min-[1440px]:row-span-2',
};

const variantClass: Record<TileVariant, string> = {
  default: 'bg-s1 text-tx [&_.tile-muted]:text-tx-2',
  accent: 'bg-accent text-accent-on',
  emphasis: 'bg-s2 text-tx border border-line [&_.tile-muted]:text-tx-2',
  inverse: 'bg-inv text-inv-tx',
};

const variantChrome: Record<TileVariant, string> = {
  default: 'text-tx-3',
  accent: 'text-[color:color-mix(in_srgb,var(--ac-on)_75%,transparent)]',
  emphasis: 'text-tx-3',
  inverse: 'text-inv-tx-2',
};

export function Tile({
  size = 's',
  variant = 'default',
  header,
  headerEnd,
  children,
  wide = false,
  className,
  ...props
}: TileProps) {
  const onAccent = variant === 'accent';

  return (
    <article
      className={cn(
        'tile flex min-h-0 flex-col overflow-hidden rounded-tile p-[calc(1rem*var(--d))]',
        'transition-[transform,background-color] duration-200 hover:-translate-y-px',
        'motion-reduced:hover:translate-y-0 motion-off:hover:translate-y-0',
        sizeGrid[size],
        wide && 'max-[2559px]:hidden min-[2560px]:col-span-2',
        variantClass[variant],
        onAccent &&
          '[&_.tile-body]:text-accent-on [&_.tile-muted]:text-[color:color-mix(in_srgb,var(--ac-on)_75%,transparent)] [&_.tile-accent-em]:text-accent-on',
        className,
      )}
      {...props}
    >
      {header ? (
        <header
          className={cn(
            'mb-2 flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.07em]',
            variantChrome[variant],
          )}
        >
          <span className="flex-1">{header}</span>
          {headerEnd ? (
            <span className="ml-auto normal-case tracking-normal">{headerEnd}</span>
          ) : null}
        </header>
      ) : null}
      <div className="tile-body flex min-h-0 flex-1 flex-col">{children}</div>
    </article>
  );
}