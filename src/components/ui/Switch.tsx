import { cn } from '@/lib/cn';

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  id?: string;
  'aria-label'?: string;
}

export function Switch({ checked, onCheckedChange, id, 'aria-label': ariaLabel }: SwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative h-[1.2rem] w-[2.1rem] shrink-0 rounded-full transition-colors duration-200',
        checked ? 'bg-accent' : 'bg-s3',
      )}
    >
      <span
        className={cn(
          'absolute top-[0.15rem] left-[0.15rem] h-[0.9rem] w-[0.9rem] rounded-full transition-transform duration-200',
          checked
            ? 'translate-x-[0.9rem] bg-accent-on'
            : 'translate-x-0 bg-tx-2',
        )}
      />
    </button>
  );
}