import type { CSSProperties } from 'react';

export function SolidBackground({
  base,
  className,
  style,
}: {
  base: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={className}
      style={{ backgroundColor: base, ...style }}
      aria-hidden
    />
  );
}