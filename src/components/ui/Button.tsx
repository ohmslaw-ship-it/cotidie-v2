import type { ButtonHTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const variantClass: Record<Variant, string> = {
  primary:
    'bg-accent text-accent-on font-semibold hover:bg-accent-h border border-transparent',
  secondary:
    'bg-s1 text-tx-2 font-medium hover:bg-s2 hover:text-tx border border-transparent',
  ghost:
    'bg-transparent text-tx-2 hover:bg-s2 hover:text-tx border border-transparent',
  danger:
    'bg-s2 text-tx border border-line hover:border-accent hover:text-accent',
};

const sizeClass: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs rounded-control',
  md: 'h-[2.2rem] px-[0.9rem] text-[0.82rem] rounded-control',
};

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap transition-colors duration-200',
        'disabled:opacity-45 disabled:pointer-events-none',
        variantClass[variant],
        sizeClass[size],
        className,
      )}
      {...props}
    />
  );
}