import { Tile } from '@/components/ui';

const PLACEHOLDER_ROWS = [
  { size: 'l' as const, header: 'Journal · today', variant: 'default' as const },
  { size: 'm' as const, header: 'Up next', variant: 'default' as const },
  { size: 's' as const, header: 'Weather', variant: 'default' as const },
  { size: 's' as const, header: 'Habits', variant: 'default' as const },
  { size: 'm' as const, header: 'Today · placeholder', variant: 'default' as const },
  { size: 's' as const, header: 'On this day', variant: 'accent' as const },
  { size: 's' as const, header: 'Streak', variant: 'default' as const },
  { size: 'm' as const, header: 'Mood · this week', variant: 'default' as const },
  { size: 's' as const, header: 'Reading', variant: 'inverse' as const },
  { size: 's' as const, header: 'Focus', variant: 'default' as const },
  { size: 'm' as const, header: 'Inbox · placeholder', variant: 'default' as const },
];

export function TodayBento() {
  return (
    <div
      className={[
        'grid h-full auto-rows-fr grid-flow-dense gap-[calc(0.6rem*var(--d))]',
        'max-md:grid-cols-1 max-md:auto-rows-auto',
        'md:grid-cols-2 md:grid-rows-none md:max-[1439px]:auto-rows-auto',
        'min-[1440px]:grid-cols-4 min-[1440px]:grid-rows-3',
        'min-[2560px]:grid-cols-6 min-[2560px]:grid-rows-3',
      ].join(' ')}
    >
      {PLACEHOLDER_ROWS.map((t, i) => (
        <Tile key={i} size={t.size} variant={t.variant} header={t.header}>
          <p className="text-[0.8rem] leading-snug text-tx-2">
            Phase 1 placeholder — real journal, tasks and metrics land in later
            phases.
          </p>
          {t.size === 'l' ? (
            <p className="mt-2 text-2xl font-medium tracking-tight">
              What <span className="text-accent">matters</span> today?
            </p>
          ) : null}
          {t.variant === 'accent' || t.size === 's' ? (
            <div className="mt-auto pt-3 text-3xl font-semibold tracking-tight">
              —
            </div>
          ) : null}
        </Tile>
      ))}
    </div>
  );
}