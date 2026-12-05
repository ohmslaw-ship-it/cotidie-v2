import { cn } from '@/lib/cn';

type Props = {
  value: number | null;
  onChange?: (value: number) => void;
  disabled?: boolean;
  className?: string;
};

/** Five-step mood selector using accent bars (no emoji). */
export function MoodScale({ value, onChange, disabled, className }: Props) {
  return (
    <div
      className={cn('flex gap-1', className)}
      role={onChange ? 'group' : undefined}
      aria-label={onChange ? 'Mood' : undefined}
    >
      {[1, 2, 3, 4, 5].map((step) => {
        const on = value === step;
        const Tag = onChange ? 'button' : 'span';
        return (
          <Tag
            key={step}
            type={onChange ? 'button' : undefined}
            disabled={disabled}
            aria-pressed={onChange ? on : undefined}
            aria-label={onChange ? `Mood ${step} of 5` : undefined}
            onClick={onChange ? () => onChange(step) : undefined}
            className={cn(
              'h-9 flex-1 rounded-control transition-colors',
              on
                ? 'bg-accent shadow-[inset_0_1px_0_rgb(255_255_255/0.12)]'
                : 'bg-s3 opacity-70',
              onChange && !disabled && 'hover:opacity-100',
              disabled && 'cursor-not-allowed opacity-40',
            )}
          />
        );
      })}
    </div>
  );
}