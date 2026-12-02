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
import { todayYmd } from '@/data/ids';
import { tasksRepo } from '@/data/repos/tasks';
import type { Task } from '@/data/types';
import { formatWordCount } from '@/features/journal/format';
import { TipTapPreview } from '@/features/journal/TipTapPreview';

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

const HEAT_LEVEL: Record<number, string> = {
  0: 'bg-s3',
  1: 'bg-[color:color-mix(in_srgb,var(--ac)_25%,var(--s3))]',
  2: 'bg-[color:color-mix(in_srgb,var(--ac)_48%,var(--s3))]',
  3: 'bg-[color:color-mix(in_srgb,var(--ac)_72%,var(--s3))]',
  4: 'bg-accent',
};

function JournalHeatmap({ levels }: { levels: number[] }) {
  return (
    <div
      className="mt-auto w-fit gap-[3px] pt-2"
      style={{
        display: 'grid',
        gridTemplateRows: 'repeat(7, auto)',
        gridAutoFlow: 'column',
        gridAutoColumns: 'auto',
      }}
      aria-hidden
    >
      {levels.map((level, i) => (
        <span
          key={i}
          className={cn('size-[0.58rem] rounded-[3px]', HEAT_LEVEL[level] ?? HEAT_LEVEL[0])}
        />
      ))}
    </div>
  );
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
        {task.dueTime ?? ''}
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
  const journalContent = todayEntry?.content;
  const journalTitle = todayEntry?.title?.trim() || null;
  const mood = todayEntry?.mood ?? null;

  return (
    <div
      className={[
        'grid h-full min-h-0 w-full grid-flow-dense content-start items-stretch gap-[calc(0.6rem*var(--d))]',
        'max-md:grid-cols-1 max-md:auto-rows-auto',
        'md:grid-cols-2 md:auto-rows-auto',
        'min-[1440px]:max-[2559px]:grid-cols-4 min-[1440px]:max-[2559px]:grid-rows-3',
        'min-[2560px]:grid-flow-dense min-[2560px]:grid-cols-6 min-[2560px]:grid-rows-3',
      ].join(' ')}
    >
      {/* Journal */}
      <Tile
        size="l"
        header="Journal · today"
        headerEnd={
          todayEntry ? (
            <Link to="/journal" className="text-inherit hover:opacity-80">
              {formatWordCount(journalWords)} words · open ↗
            </Link>
          ) : undefined
        }
      >
        {todayEntry ? (
          <div className="flex min-h-0 flex-1 flex-col gap-0">
            <p className="text-tile-lead mb-2 shrink-0">{journalTitle ?? 'Today'}</p>
            {journalContent ? (
              <TipTapPreview
                content={journalContent}
                clamp
                className="mb-2 min-h-0 shrink overflow-hidden"
              />
            ) : null}
            <div className="mt-auto flex shrink-0 gap-1.5 pt-2">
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
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void navigate(`/journal/${todayYmd()}`)}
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
        <p className="text-stat text-tx leading-none tracking-tight">17°</p>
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
        <JournalHeatmap levels={heatmap} />
      </Tile>

      {/* 2560-only tiles — mock order for dense 6×3 pack */}
      <Tile size="m" header="Mood · this week" wide>
        <p className="text-tile-sub text-tx-2">
          Mostly steady — Friday dipped after the Meesho rejection email.
        </p>
        <MoodSparkline />
        <div className="text-meta mt-auto flex justify-between pt-2 text-tx-3">
          <span>Mon</span>
          <span>Fri · Meesho</span>
          <span>Sun</span>
        </div>
      </Tile>

      <Tile size="s" variant="emphasis" header="Reading" wide>
        <p className="text-stat text-tx">
          164<small className="text-stat-unit text-tx-3">pp</small>
        </p>
        <p className="text-tile-sub mt-1 text-tx-2">Inspired · ch. 7 of 12</p>
      </Tile>

      <Tile size="s" header="Focus" wide>
        <p className="text-stat text-tx">
          18.5<small className="text-stat-unit text-tx-3">h</small>
        </p>
        <p className="text-tile-sub mt-1 text-tx-2">deep work this week</p>
      </Tile>

      <Tile size="m" header="Inbox · 4" wide>
        <ul className="overflow-hidden">
          {[
            'Book dentist — Baner',
            'Call Rohan re: CRED referral',
            'Pay Airtel fibre bill',
            'Reply to Swiggy recruiter',
          ].map((title) => (
            <li
              key={title}
              className="text-list-row flex items-center gap-2 border-b border-line py-[calc(0.34rem*var(--d))] last:border-0"
            >
              <span className="size-4 shrink-0 rounded-[0.3rem] border-[1.5px] border-tx-3" />
              <span className="truncate">{title}</span>
            </li>
          ))}
        </ul>
      </Tile>
    </div>
  );
}

function MoodSparkline() {
  const pts = [6, 6.5, 5, 7, 3, 5.5, 7.5];
  const poly = pts
    .map((v, i) => `${i * (200 / (pts.length - 1))},${60 - v * 6}`)
    .join(' ');
  return (
    <svg
      className="mt-2 min-h-[3rem] w-full flex-1"
      viewBox="0 0 200 60"
      preserveAspectRatio="none"
      aria-hidden
    >
      <polyline
        points={poly}
        fill="none"
        stroke="var(--ac)"
        strokeWidth="2.5"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  );
}