import { useMemo } from 'react';

import type { Entry } from '@/data/types';
import { cn } from '@/lib/cn';

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function heatLevel(words: number): number {
  if (words === 0) return 0;
  if (words < 60) return 1;
  if (words < 140) return 2;
  if (words < 280) return 3;
  return 4;
}

const DOT: Record<number, string> = {
  0: '',
  1: 'bg-[color:color-mix(in_srgb,var(--ac)_30%,var(--s3))]',
  2: 'bg-[color:color-mix(in_srgb,var(--ac)_50%,var(--s3))]',
  3: 'bg-[color:color-mix(in_srgb,var(--ac)_75%,var(--s3))]',
  4: 'bg-accent',
};

type Props = {
  month: Date;
  entries: Entry[];
  selectedDate: string;
  onMonthChange: (d: Date) => void;
  onNavigate: (path: string) => void;
};

export function JournalCalendar({ month, entries, selectedDate, onMonthChange, onNavigate }: Props) {
  const byDate = useMemo(() => {
    const map = new Map<string, Entry[]>();
    for (const e of entries) {
      if (e.kind !== 'daily') continue;
      const list = map.get(e.date) ?? [];
      list.push(e);
      map.set(e.date, list);
    }
    return map;
  }, [entries]);

  const y = month.getFullYear();
  const m = month.getMonth();
  const first = new Date(y, m, 1);
  const startPad = first.getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const cells: { date: string | null; day: number | null }[] = [];
  for (let i = 0; i < startPad; i++) cells.push({ date: null, day: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const date = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ date, day: d });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-sm">
        <button
          type="button"
          className="rounded-md px-2 py-1 hover:bg-s2"
          onClick={() => onMonthChange(new Date(y, m - 1, 1))}
        >
          ‹
        </button>
        <span className="font-medium">
          {month.toLocaleString(undefined, { month: 'long', year: 'numeric' })}
        </span>
        <button
          type="button"
          className="rounded-md px-2 py-1 hover:bg-s2"
          onClick={() => onMonthChange(new Date(y, m + 1, 1))}
        >
          ›
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[0.65rem] text-tx-3">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, i) => {
          if (!cell.date) return <span key={i} />;
          const list = byDate.get(cell.date) ?? [];
          const words = list.reduce((acc, e) => acc + wordCount(e.plainText), 0);
          const level = list.length ? heatLevel(words) : 0;
          const active = cell.date === selectedDate;
          return (
            <button
              key={cell.date}
              type="button"
              onClick={() => onNavigate(`/journal/${cell.date}`)}
              className={cn(
                'relative flex h-8 items-center justify-center rounded-md text-xs hover:bg-s2',
                active && 'bg-s3 font-semibold text-tx',
              )}
            >
              {cell.day}
              {level > 0 ? (
                <span
                  className={cn('absolute bottom-0.5 size-1 rounded-full', DOT[level])}
                  aria-hidden
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}