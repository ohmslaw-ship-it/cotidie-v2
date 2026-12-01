import { forwardRef, type InputHTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

export const Slider = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Slider({ className, type = 'range', ...props }, ref) {
    return (
      <input
        ref={ref}
        type={type}
        className={cn('w-full min-w-0 cursor-pointer accent-accent', className)}
        {...props}
      />
    );
  },
);