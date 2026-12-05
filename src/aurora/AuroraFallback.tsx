import { cn } from '@/lib/cn';

import type { ResolvedPalette } from './palette';
import type { BackgroundMotion, BackgroundPattern } from './schema';

const BLOB_POS = [
  'top-[8%] left-[12%]',
  'top-[42%] right-[10%]',
  'bottom-[12%] left-[28%]',
  'bottom-[22%] right-[22%]',
];

export function AuroraFallback({
  pattern,
  motion,
  palette,
  embedded = false,
}: {
  pattern: BackgroundPattern;
  motion: BackgroundMotion;
  palette: ResolvedPalette;
  embedded?: boolean;
}) {
  const root =
    embedded
      ? 'pointer-events-none absolute inset-0 overflow-hidden bg-[var(--aurora-base)]'
      : 'pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[var(--aurora-base)]';

  if (pattern === 'off') {
    return <div className={root} aria-hidden />;
  }

  const animated = motion !== 'static';
  const blobs = palette.colors.slice(0, 4);

  return (
    <div className={root} aria-hidden>
      {blobs.map((color, i) => (
        <span
          key={i}
          className={cn(
            'absolute h-[min(55vw,42rem)] w-[min(55vw,42rem)] rounded-full opacity-70 blur-[80px]',
            BLOB_POS[i],
            animated && pattern === 'mesh' && 'animate-aurora-drift',
            animated && pattern === 'aurora' && 'animate-aurora-ribbon',
            animated && pattern === 'waves' && 'animate-aurora-wave',
            animated && pattern === 'nebula' && 'animate-aurora-nebula',
          )}
          style={{
            background: `radial-gradient(circle at 30% 30%, ${color}, transparent 68%)`,
            animationDelay: `${i * 0.9}s`,
          }}
        />
      ))}
    </div>
  );
}