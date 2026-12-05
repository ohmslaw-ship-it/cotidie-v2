import { cn } from '@/lib/cn';
import { ICON_COMPONENTS, normalizeIconName } from '@/lib/icons';

export type AppIconSize = 'dense' | 'nav';

const SIZE_PX: Record<AppIconSize, number> = {
  dense: 16,
  nav: 18,
};

type Props = {
  name: string;
  size?: AppIconSize;
  className?: string;
  /** Used when legacy icon cannot be mapped. */
  fallbackSpaceName?: string;
  'aria-hidden'?: boolean;
};

export function AppIcon({
  name,
  size = 'dense',
  className,
  fallbackSpaceName,
  ...rest
}: Props) {
  const resolved = normalizeIconName(name, fallbackSpaceName);
  const Icon = ICON_COMPONENTS[resolved];
  const px = SIZE_PX[size];
  return (
    <Icon
      size={px}
      strokeWidth={1.75}
      className={cn('shrink-0 text-current', className)}
      aria-hidden={rest['aria-hidden'] ?? true}
    />
  );
}