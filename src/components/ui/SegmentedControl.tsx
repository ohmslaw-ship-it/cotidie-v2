import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

export interface SegmentedControlProps<T extends string> {
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
  className?: string;
  size?: 'sm' | 'md';
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  className,
  size = 'md',
}: SegmentedControlProps<T>) {
  return (
    <div
      className={cn(
        'inline-flex gap-0.5 rounded-[0.8rem] bg-s1 p-[0.22rem]',
        className,
      )}
      role="tablist"
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(opt.value)}
            className={cn(
              'whitespace-nowrap rounded-[0.6rem] text-tx-2 transition-colors hover:text-tx',
              size === 'md' ? 'px-3 py-1.5 text-[0.8rem]' : 'px-2 py-1 text-xs',
              selected && 'bg-s3 text-tx',
            )}
          >
            {opt.icon ? (
              <span className="mr-1.5 inline opacity-70">{opt.icon}</span>
            ) : null}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}