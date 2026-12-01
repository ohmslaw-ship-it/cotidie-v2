import { forwardRef, type InputHTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          'h-[2.1rem] w-full rounded-md border border-line bg-s2 px-3 text-[0.8rem] text-tx',
          'outline-none transition-[border-color] focus:border-accent',
          className,
        )}
        {...props}
      />
    );
  },
);