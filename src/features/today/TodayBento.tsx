import { Link, useNavigate } from 'react-router-dom';

import { Tile } from '@/components/ui';
import { useUiStore } from '@/app/ui-store';
import { cn } from '@/lib/cn';
import {
  useAllTasksDueToday,
  useHabitStreaks,
  useHabits,
  useHabitsDoneToday,
  useHabitsLoggedTodayIds,
  useJournalHeatmap,
  useJournalStreak,
  useOnThisDayEntries,
  useTodayEntry,
  useUpNextToday,
} from '@/data/hooks';
import { tasksRepo } from '@/data/repos/tasks';
import type { Task } from '@/data/types';

const MOODS = ['😞', '😕', '😐', '🙂', '😄'] as const;

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function firstParagraphs(text: string, max = 280): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  const chunk = trimmed.slice(0, max);
  return chunk + (trimmed.length > max ? '…' : '');
}

function formatClock(d = new Date()): string {
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
}

function HeatCell({ level }: { level: number }) {
  const cls =
    level >= 4
      ? 'bg-accent'
      : level === 3
        ? 'bg-[color:color-mix(in_srgb,var(--ac)_72%,var(--s3))]'
        : level === 2
          ? 'bg-[color:color-mix(in_srgb,var(--ac)_48%,var(--s3))]'
          : level === 1
            ? 'bg-[color:color-mix(in_srgb,var(--ac)_25%,var(--s3))]'
            : 'bg-s3';
  return <i className={cn('aspect-square w-full rounded-[3px]', cls)} aria-hidden />;
}

function TaskCheckRow({
  task,
  onToggle,
}: {
  task: Task;
  onToggle: (task: Task) => void;
}) {
  const done = task.status === 'done';
  return (
    <li
      className={cn(
        'text-list-row flex items-center gap-2 border-b border-line py-[calc(0.34rem*var(--d))] last:border-0',
        done && 'opacity-90',
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        onClick={() => onToggle(task)}
        className={cn(
          'mt-0.5 size-4 shrink-0 rounded-[0.3rem] border-[1.5px] border-tx-3',
          done && 'border-accent bg-accent',
        )}
      />
      <span className={cn('min-w-0 flex-1 truncate', done && 'text-tx-3 line-through')}>
        {task.title}
      </span>
      <span className="text-meta ml-auto shrink-0 text-tx-3">
        {task.dueTime ?? (done ? 'done' : '')}
      </span>
    </li>
  );
}

export function TodayBento() {
  const spaceId = useUiStore((s) => s.spaceId);
  const navigate = useNavigate();

  const todayEntry = useTodayEntry(spaceId);
  const allTodayTasks = useAllTasksDueToday(spaceId) ?? [];
  const upNext = useUpNextToday(spaceId) ?? [];
  const habits = useHabits(spaceId) ?? [];
  const habitsToday = useHabitsDoneToday(spaceId);
  const habitsLoggedToday = useHabitsLoggedTodayIds(spaceId);
  const habitStreaks = useHabitStreaks(spaceId);
  const streak = useJournalStreak(spaceId) ?? 0;
  const heatmap = useJournalHeatmap(spaceId) ?? [];
  const onThisDay = useOnThisDayEntries(spaceId) ?? [];

  const doneCount = allTodayTasks.filter((t) => t.status === 'done').length;
  const now = formatClock();
  const nowMin = now;

  const toggleTask = (task: Task) => {
    void tasksRepo.update(task.id, {
      status: task.status === 'done' ? 'todo' : 'done',
    });
  };

  let nextIdx = upNext.findIndex((t) => (t.dueTime ?? '') >= nowMin);
  if (nextIdx < 0 && upNext.length) nextIdx = 0;

  const journalWords = todayEntry ? wordCount(todayEntry.plainText) : 0;
  const journalBody = todayEntry ? firstParagraphs(todayEntry.plainText) : '';
  const journalTitle = todayEntry?.title?.trim() || null;
  const mood = todayEntry?.mood ?? null;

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
      {/* Journal */}
      <Tile
        size="l"
        header="Journal · today"
        headerEnd={
          todayEntry ? (
            <Link to={`/journal/${todayEntry.id}`} className="text-inherit hover:opacity-80">
              {journalWords} words · open ↗
            </Link>
          ) : undefined
        }
      >
        {todayEntry ? (
          <>
            <p className="text-tile-lead mb-[0.7rem]">{journalTitle ?? 'Today'}</p>
            {journalBody ? (
              <div className="text-tile-body min-h-0 flex-1 overflow-hidden [mask-image:linear-gradient(#000_78%,transparent)]">
                <p className="mb-2 whitespace-pre-wrap">{journalBody}</p>
              </div>
            ) : null}
            <div className="mt-auto flex gap-1.5 pt-2.5">
              {MOODS.map((m, i) => (
                <span
                  key={i}
                  className={cn(
                    'grid h-[2.1rem] flex-1 place-items-center rounded-md bg-s2 text-base',
                    mood === i + 1 ? 'bg-accent-m opacity-100 grayscale-0' : 'opacity-55 grayscale',
                  )}
                  aria-hidden
                >
                  {m}
                </span>
              ))}
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => void navigate('/journal')}
            className="group flex min-h-0 flex-1 flex-col text-left"
          >
            <p className="text-tile-lead mb-2">
              What <em className="font-normal not-italic text-accent">matters</em> today?
            </p>
            <p className="text-tile-body text-tx-2 group-hover:text-tile-body">
              Tap to open today&apos;s journal and write your first lines.
            </p>
          </button>
        )}
      </Tile>

      {/* Up next */}
      <Tile size="m" header="Up next" headerEnd={<span className="text-meta text-tx-3">{now}</span>}>
        {upNext.length === 0 ? (
          <p className="text-tile-sub text-tx-2">No timed items left — enjoy the open block.</p>
        ) : (
          <ul className="flex flex-col gap-0 overflow-hidden">
            {upNext.map((task, i) => {
              const isNow = i === nextIdx;
              const isPast = i < nextIdx;
              return (
                <li
                  key={task.id}
                  className={cn(
                    'text-list-row grid grid-cols-[3rem_0.2rem_minmax(0,1fr)] items-center gap-2.5 py-[0.18rem]',
                    isPast && 'opacity-40',
                  )}
                >
                  <span className="text-meta text-tx-3">{task.dueTime}</span>
                  <span
                    className={cn('h-6 rounded-full bg-s3', isNow && 'bg-accent')}
                    aria-hidden
                  />
                  <span className="truncate">{task.title}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Tile>

      {/* Weather */}
      <Tile size="s" header="Pune">
        <p className="text-stat text-tx">
          17<span className="text-stat-unit text-tx-3">°</span>
        </p>
        <p className="text-tile-sub mt-1.5 text-tx-2">
          Clear · ↑ 06:52 ↓ 17:58
          <br />
          Good walk weather this evening
        </p>
        <div className="text-meta mt-auto flex justify-between pt-3 text-center text-tx-3">
          {[
            ['09', '16'],
            ['12', '22'],
            ['15', '25'],
            ['18', '21'],
            ['21', '18'],
          ].map(([h, t]) => (
            <span key={h}>
              <b className="text-tile-sub block font-medium text-tx">{t}°</b>
              {h}
            </span>
          ))}
        </div>
      </Tile>

      {/* Habits */}
      <Tile size="s" header="Habits">
        <p className="text-stat text-tx">
          {habitsToday?.done ?? 0}
          <small className="text-stat-unit text-tx-3">
            /{habitsToday?.total ?? habits.length}
          </small>
        </p>
        <ul className="mt-2 flex flex-col overflow-hidden">
          {habits.length === 0 ? (
            <li className="text-tile-sub text-tx-3">No habits in this space</li>
          ) : (
            habits.map((h) => {
              const streakDays = habitStreaks.get(h.id) ?? 0;
              const doneToday = habitsLoggedToday.has(h.id);
              return (
                <li
                  key={h.id}
                  className={cn(
                    'text-tile-sub flex cursor-default items-center gap-2 py-[0.18rem]',
                    doneToday ? 'text-tx' : 'text-tx-2',
                  )}
                >
                  <i
                    className={cn(
                      'size-[0.55rem] shrink-0 rounded-full border-[1.5px] border-tx-3',
                      doneToday && 'border-accent bg-accent',
                    )}
                    aria-hidden
                  />
                  <span className="truncate">{h.name}</span>
                  <span className="text-meta ml-auto text-tx-3">{streakDays}d</span>
                </li>
              );
            })
          )}
        </ul>
      </Tile>

      {/* Today tasks */}
      <Tile
        size="m"
        header={
          allTodayTasks.length
            ? `Today · ${doneCount} of ${allTodayTasks.length}`
            : 'Today · tasks'
        }
      >
        {allTodayTasks.length === 0 ? (
          <p className="text-tile-sub text-tx-2">Nothing scheduled for today.</p>
        ) : (
          <ul className="overflow-hidden">
            {allTodayTasks.slice(0, 8).map((t) => (
              <TaskCheckRow key={t.id} task={t} onToggle={toggleTask} />
            ))}
          </ul>
        )}
      </Tile>

      {/* On this day */}
      <Tile size="s" variant="accent" header="On this day">
        {onThisDay.length === 0 ? (
          <p className="text-tile-sub text-[color:color-mix(in_srgb,var(--ac-on)_80%,transparent)]">
            Past years on this date will appear here once you have more journal history.
          </p>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
            {onThisDay.slice(0, 2).map((e, i) => (
              <div key={e.id} className={i === 1 ? 'mt-auto' : undefined}>
                <p className="text-tile-label mb-1 text-[color:color-mix(in_srgb,var(--ac-on)_65%,transparent)]">
                  {e.date.slice(0, 4)}
                </p>
                <p className="text-tile-body text-[0.88rem] text-[color:color-mix(in_srgb,var(--ac-on)_90%,transparent)]">
                  &ldquo;{firstParagraphs(e.plainText || e.title, 120)}&rdquo;
                </p>
              </div>
            ))}
          </div>
        )}
      </Tile>

      {/* Streak */}
      <Tile size="s" header="Streak">
        <p className="text-stat text-tx">
          {streak}
          <small className="text-stat-unit text-tx-3">d</small>
        </p>
        <p className="text-tile-sub mt-1 text-tx-2">journaling — keep the chain</p>
        <div
          className="mt-auto grid max-h-[5.5rem] min-h-[3rem] flex-1 grid-flow-col grid-rows-7 gap-[3px]"
          style={{ gridAutoColumns: '1fr' }}
          aria-hidden
        >
          {heatmap.map((level, i) => (
            <HeatCell key={i} level={level} />
          ))}
        </div>
      </Tile>

      {/* Reading — wide at 2560 */}
      <Tile
        size="s"
        variant="inverse"
        header="Reading"
        wide
        className="[&_.text-stat]:text-inv-tx"
      >
        <p className="text-stat text-inv-tx">
          164<small className="text-stat-unit text-inv-tx-2">pp</small>
        </p>
        <p className="text-tile-sub mt-1 text-inv-tx-2">Inspired · ch. 7 of 12</p>
      </Tile>
    </div>
  );
}