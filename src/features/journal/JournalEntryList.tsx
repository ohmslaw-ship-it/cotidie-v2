import { useVirtualizer } from '@tanstack/react-virtual';
import { useMemo, useRef } from 'react';
import type { Entry } from '@/data/types';
import { cn } from '@/lib/cn';

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function moodLabel(mood: number | null): string {
  if (!mood) return '';
  return `${mood}/5`;
}

export function filterEntries(entries: Entry[], filter: {
  query: string;
  tag: string | null;
  mood: number | null;
  from: string | null;
  to: string | null;
}): Entry[] {
  let rows = entries;
  const q = filter.query.trim().toLowerCase();
  if (q) {
    rows = rows.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.plainText.toLowerCase().includes(q) ||
        e.tags.some((t) => t.includes(q)),
    );
  }
  if (filter.tag) rows = rows.filter((e) => e.tags.includes(filter.tag!));
  if (filter.mood) rows = rows.filter((e) => e.mood === filter.mood);
  if (filter.from) rows = rows.filter((e) => e.date >= filter.from!);
  if (filter.to) rows = rows.filter((e) => e.date <= filter.to!);
  return rows;
}

type Props = {
  entries: Entry[];
  activeDate?: string;
  activeEntryId?: string;
  filter: Parameters<typeof filterEntries>[1];
  onNavigate: (path: string) => void;
};

export function JournalEntryList({ entries, activeDate, activeEntryId, filter, onNavigate }: Props) {
  const parentRef = useRef<HTMLDivElement>(null);
  const filtered = useMemo(() => filterEntries(entries, filter), [entries, filter]);

  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 52,
    overscan: 12,
  });

  return (
    <div ref={parentRef} className="min-h-0 flex-1 overflow-auto scrollbar-thin">
      <div
        style={{ height: `${virtualizer.getTotalSize()}px`, width: '100%', position: 'relative' }}
      >
        {virtualizer.getVirtualItems().map((item) => {
          const e = filtered[item.index]!;
          const href = e.kind === 'daily' ? `/journal/${e.date}` : `/journal/e/${e.id}`;
          const active = e.id === activeEntryId || (e.kind === 'daily' && e.date === activeDate);
          const words = wordCount(e.plainText);
          return (
            <div
              key={e.id}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: `${item.size}px`,
                transform: `translateY(${item.start}px)`,
              }}
            >
              <button
                type="button"
                onClick={() => onNavigate(href)}
                className={cn(
                  'flex w-full flex-col gap-0.5 border-b border-line px-2 py-2 text-left text-sm hover:bg-s2',
                  active && 'bg-s3 text-tx',
                )}
              >
                <span className="flex items-center gap-2 truncate font-medium">
                  {e.kind === 'daily' ? e.date : e.title}
                  {e.mood ? (
                    <span className="font-tabular text-xs text-accent">{moodLabel(e.mood)}</span>
                  ) : null}
                </span>
                <span className="truncate text-xs text-tx-3">
                  {words} words · {e.title || 'Untitled'}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}