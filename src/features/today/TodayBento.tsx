import { Tile } from '@/components/ui';
import { useUiStore } from '@/app/ui-store';
import {
  useHabitsDoneToday,
  useJournalStreak,
  useTodayEntry,
  useTodayTasks,
} from '@/data/hooks';

type TileDef = {
  size: 's' | 'm' | 'l';
  header: string;
  variant: 'default' | 'accent' | 'emphasis';
  wide?: boolean;
  showLead?: boolean;
  showStat?: boolean;
  statKey?: 'tasks' | 'habits' | 'streak';
};

const TILES: TileDef[] = [
  { size: 'l', header: 'Journal · today', variant: 'default', showLead: true },
  { size: 'm', header: 'Up next', variant: 'default', statKey: 'tasks' },
  { size: 's', header: 'Weather', variant: 'default', showStat: true },
  { size: 's', header: 'Habits', variant: 'default', showStat: true, statKey: 'habits' },
  { size: 's', header: 'Today · tasks', variant: 'default', statKey: 'tasks' },
  { size: 's', header: 'On this day', variant: 'accent', showStat: true },
  { size: 's', header: 'Streak', variant: 'default', showStat: true, statKey: 'streak' },
  { size: 's', header: 'Reading', variant: 'emphasis', showStat: true },
  { size: 'm', header: 'Mood · this week', variant: 'default', wide: true },
  { size: 's', header: 'Focus', variant: 'default', showStat: true, wide: true },
  { size: 's', header: 'Inbox · placeholder', variant: 'default', showStat: true, wide: true },
];

const PLACEHOLDER =
  'Phase 1 placeholder — real journal, tasks and metrics land in later phases.';

export function TodayBento() {
  const spaceId = useUiStore((s) => s.spaceId);
  const todayEntry = useTodayEntry(spaceId);
  const todayTasks = useTodayTasks(spaceId);
  const habits = useHabitsDoneToday(spaceId);
  const streak = useJournalStreak(spaceId);

  const statFor = (key?: TileDef['statKey']) => {
    if (!key) return '—';
    if (key === 'tasks') return String(todayTasks?.length ?? 0);
    if (key === 'habits' && habits) return `${habits.done}/${habits.total}`;
    if (key === 'streak') return String(streak ?? 0);
    return '—';
  };

  const journalLead = todayEntry?.title?.trim() || null;

  return (
    <div
      className={[
        'grid h-full min-h-0 w-full grid-flow-dense content-start items-stretch gap-[calc(0.6rem*var(--d))]',
        'max-md:grid-cols-1 max-md:auto-rows-auto',
        'md:grid-cols-2 md:auto-rows-auto',
        'min-[1440px]:max-[2559px]:grid-cols-4 min-[1440px]:max-[2559px]:grid-rows-3',
        'min-[2560px]:grid-cols-6 min-[2560px]:grid-rows-3',
      ].join(' ')}
    >
      {TILES.map((t, i) => (
        <Tile key={i} size={t.size} variant={t.variant} header={t.header} wide={t.wide}>
          {t.showLead && journalLead ? (
            <p className="text-[0.84rem] text-tx-2 line-clamp-3">{journalLead}</p>
          ) : (
            <p className="tile-muted text-[0.8rem] leading-snug">{PLACEHOLDER}</p>
          )}
          {t.showLead ? (
            <p className="mt-2 text-2xl font-medium tracking-tight text-tx">
              What <em className="tile-accent-em font-normal not-italic text-accent">matters</em>{' '}
              today?
            </p>
          ) : null}
          {t.showStat || t.statKey ? (
            <div className="tile-muted mt-auto pt-3 text-3xl font-semibold tracking-tight">
              {statFor(t.statKey)}
            </div>
          ) : null}
        </Tile>
      ))}
    </div>
  );
}