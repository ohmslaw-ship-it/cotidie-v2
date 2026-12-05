import { useOnThisDayEntries } from '@/data/hooks';
import type { Entry } from '@/data/types';
import { MoodScale } from '@/components/ui/MoodScale';
import { AppIcon } from '@/components/ui/AppIcon';
import { formatWordCount, journalReadingMinutes } from '@/features/journal/format';
import { useJournalStore } from '@/features/journal/journal-store';
import { linkTypeIconName, useResolvedEntryLinks } from '@/features/journal/resolve-links';
import { TipTapPreview } from '@/features/journal/TipTapPreview';
import { cn } from '@/lib/cn';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/data/db';

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

type Props = {
  entry: Entry | null;
  entryId: string | undefined;
  spaceId: string;
  streak: number;
  onMood: (m: number) => void;
  onEnergy: (e: number | null) => void;
  onRestoreSnapshot: (content: unknown, title: string) => void;
  onNavigate: (path: string) => void;
};

export function JournalRail({
  entry,
  entryId,
  spaceId,
  streak,
  onMood,
  onEnergy,
  onRestoreSnapshot,
  onNavigate,
}: Props) {
  const historyOpen = useJournalStore((s) => s.historyOpen);
  const setHistoryOpen = useJournalStore((s) => s.setHistoryOpen);
  const onThisDay = useOnThisDayEntries(spaceId) ?? [];
  const linkCards = useResolvedEntryLinks(entryId) ?? [];

  const snapshots = useLiveQuery(async () => {
    if (!entryId) return [];
    const rows = await db.entrySnapshots.where('entryId').equals(entryId).toArray();
    rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return rows;
  }, [entryId], []);

  const words = entry ? wordCount(entry.plainText) : 0;
  const linkedFrom = linkCards.filter((c) => c.direction === 'in');
  const linkedTo = linkCards.filter((c) => c.direction === 'out');

  return (
    <aside className="flex min-h-0 w-full flex-col gap-4 overflow-auto p-4 text-sm max-md:pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))]">
      <section>
        <p className="text-tile-label mb-2">Mood</p>
        <MoodScale
          value={entry?.mood ?? null}
          onChange={onMood}
          disabled={!entry && !entryId}
        />
        <p className="text-tile-label mt-4 mb-2">Energy</p>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((v) => (
            <button
              key={v}
              type="button"
              className={cn(
                'font-tabular h-8 flex-1 rounded-control bg-s3 text-xs',
                entry?.energy === v && 'bg-accent-m text-tx ring-2 ring-accent',
              )}
              onClick={() => onEnergy(entry?.energy === v ? null : v)}
            >
              {v}
            </button>
          ))}
        </div>
      </section>

      {entry?.tags.length ? (
        <section>
          <p className="text-tile-label mb-2">Tags</p>
          <div className="flex flex-wrap gap-1">
            {entry.tags.map((t) => (
              <span key={t} className="rounded-chip bg-s3 px-2 py-0.5 font-mono text-xs text-tx-2">
                #{t}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <p className="text-tile-label mb-2">Stats</p>
        <ul className="space-y-1 text-tx-2">
          <li>
            {formatWordCount(words)} words · ~{journalReadingMinutes(words)} min read
          </li>
          <li className="font-tabular">{streak} day streak</li>
        </ul>
      </section>

      <section>
        <p className="text-tile-label mb-2">On this day</p>
        {onThisDay.length === 0 ? (
          <p className="text-tx-3">No earlier entries on this calendar date.</p>
        ) : (
          <ul className="space-y-2">
            {onThisDay.slice(0, 5).map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  className="text-accent hover:underline"
                  onClick={() => onNavigate(`/journal/${e.date}`)}
                >
                  {e.date}
                </button>
                <p className="truncate text-xs text-tx-3">{e.title}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {(linkedFrom.length > 0 || linkedTo.length > 0) && (
        <section>
          <p className="text-tile-label mb-2">Linked from</p>
          <ul className="space-y-2">
            {[...linkedFrom, ...linkedTo].slice(0, 12).map((c) => (
              <li
                key={c.linkId}
                className={cn(
                  'surface-tile rounded-tile bg-s3 px-2.5 py-2',
                  c.deleted && 'opacity-60',
                )}
              >
                <button
                  type="button"
                  onClick={() => onNavigate(c.href)}
                  className="flex w-full items-start gap-2 text-left hover:opacity-90"
                >
                  <AppIcon name={linkTypeIconName(c.type)} size="dense" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-tx">
                      {c.title}
                      <span className="ml-1 text-xs font-normal uppercase text-tx-3">
                        {c.direction === 'in' ? 'in' : 'out'}
                      </span>
                    </span>
                    {c.snippet ? (
                      <span className="mt-0.5 block truncate text-xs text-tx-3">{c.snippet}</span>
                    ) : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <button
          type="button"
          className="text-tile-label hover:text-tx"
          onClick={() => setHistoryOpen(!historyOpen)}
        >
          History {snapshots.length ? `(${snapshots.length})` : ''}
        </button>
        {historyOpen ? (
          <ul className="mt-2 max-h-48 space-y-2 overflow-auto">
            {snapshots.map((s) => (
              <li key={s.id} className="surface-tile rounded-control p-2">
                <p className="font-tabular text-xs text-tx-3">
                  {new Date(s.createdAt).toLocaleString()}
                </p>
                <div className="my-1 max-h-24 overflow-hidden text-xs">
                  <TipTapPreview content={s.content} clamp />
                </div>
                <button
                  type="button"
                  className="text-xs text-accent"
                  onClick={() => onRestoreSnapshot(s.content, s.title)}
                >
                  Restore
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </aside>
  );
}