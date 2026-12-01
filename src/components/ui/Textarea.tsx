import { forwardRef, type TextareaHTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'min-h-[6rem] w-full resize-y rounded-md border border-line bg-s2 px-3 py-2',
        'text-[0.84rem] text-tx outline-none transition-[border-color] focus:border-accent',
        className,
      )}
      {...props}
    />
  );
});