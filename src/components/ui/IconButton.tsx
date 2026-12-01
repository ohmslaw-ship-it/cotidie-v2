import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
}

export function IconButton({
  label,
  children,
  className,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-[1.7rem] w-[1.7rem] items-center justify-center rounded-md',
        'text-tx-3 transition-colors hover:bg-tx/10 hover:text-tx',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}