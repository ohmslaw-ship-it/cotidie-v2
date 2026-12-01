import { useEffect } from 'react';

import { cn } from '@/lib/cn';

export interface ToastProps {
  message: string | null;
  onDismiss: () => void;
  durationMs?: number;
}

export function Toast({ message, onDismiss, durationMs = 2800 }: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const t = window.setTimeout(onDismiss, durationMs);
    return () => window.clearTimeout(t);
  }, [message, durationMs, onDismiss]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'pointer-events-none fixed bottom-6 left-1/2 z-[60] max-w-[90vw] -translate-x-1/2',
        'rounded-[0.8rem] bg-s3 px-4 py-2.5 text-[0.84rem] text-tx shadow-shell',
        'transition-all duration-250',
        message ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        'motion-off:transition-none motion-reduced:transition-none',
      )}
    >
      {message}
    </div>
  );
}