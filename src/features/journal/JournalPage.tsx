import { useLiveQuery } from 'dexie-react-hooks';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useUiStore } from '@/app/ui-store';
import { Input } from '@/components/ui';
import { db } from '@/data/db';
import { todayYmd } from '@/data/ids';
import { useEntries, useJournalStreak, useSpace } from '@/data/hooks';
import { entriesRepo } from '@/data/repos/entries';
import { snapshotsRepo } from '@/data/repos/snapshots';
import type { Entry } from '@/data/types';
import { JournalCalendar } from '@/features/journal/JournalCalendar';
import { JournalEntryList } from '@/features/journal/JournalEntryList';
import { JournalRail } from '@/features/journal/JournalRail';
import { JOURNAL_PROMPTS } from '@/features/journal/journal-prompts';
import { useJournalStore } from '@/features/journal/journal-store';
import type { EditorBridge } from '@/features/journal/JournalEditor';
import type { SavePayload } from '@/features/journal/useJournalAutosave';
import { useDebouncedSave, AUTOSAVE_MS } from '@/features/journal/useJournalAutosave';
import { cn } from '@/lib/cn';

const JournalEditor = lazy(() =>
  import('@/features/journal/JournalEditor').then((m) => ({ default: m.JournalEditor })),
);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function formatSaveTime(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

function addDays(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y!, m! - 1, d!);
  dt.setDate(dt.getDate() + delta);
  return todayYmd(dt);
}

export function JournalPage() {
  const { date: dateParam, entryId: freeId } = useParams<{ date?: string; entryId?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const spaceId = useUiStore((s) => s.spaceId);
  const showToast = useUiStore((s) => s.showToast);
  const space = useSpace(spaceId);

  const focusMode = useJournalStore((s) => s.focusMode);
  const typewriterScroll = useJournalStore((s) => s.typewriterScroll);
  const railOpen = useJournalStore((s) => s.railOpen);
  const listFilter = useJournalStore((s) => s.listFilter);
  const setListFilter = useJournalStore((s) => s.setListFilter);
  const saveStatus = useJournalStore((s) => s.saveStatus);
  const savedAt = useJournalStore((s) => s.savedAt);
  const setSaveStatus = useJournalStore((s) => s.setSaveStatus);
  const promptDismissed = useJournalStore((s) => s.promptDismissed);
  const promptIndex = useJournalStore((s) => s.promptIndex);
  const dismissPrompt = useJournalStore((s) => s.dismissPrompt);
  const shufflePrompt = useJournalStore((s) => s.shufflePrompt);
  const toggleRail = useJournalStore((s) => s.toggleRail);
  const setFocusMode = useJournalStore((s) => s.setFocusMode);

  const targetDate = useMemo(() => {
    if (freeId) return null;
    if (!dateParam) return todayYmd();
    if (DATE_RE.test(dateParam)) return dateParam;
    return todayYmd();
  }, [dateParam, freeId]);

  const liveEntry = useLiveQuery(async () => {
    if (!spaceId) return undefined;
    if (freeId) return db.entries.get(freeId);
    if (!targetDate) return undefined;
    return db.entries
      .where('[spaceId+date]')
      .equals([spaceId, targetDate])
      .filter((e) => e.kind === 'daily' && e.deletedAt == null)
      .first();
  }, [spaceId, targetDate, freeId]);

  const allEntries = useEntries(spaceId) ?? [];
  const streak = useJournalStreak(spaceId) ?? 0;

  const [draftId, setDraftId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState<unknown>({ type: 'doc', content: [{ type: 'paragraph' }] });
  const [mood, setMood] = useState<number | null>(null);
  const [energy, setEnergy] = useState<number | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const loadedAt = useRef<string | null>(null);
  const typing = useRef(false);
  const editorBridge = useRef<EditorBridge | null>(null);
  const [month, setMonth] = useState(() => new Date());

  const entryId = liveEntry?.id ?? draftId;

  useEffect(() => {
    if (liveEntry === undefined) return;
    if (!liveEntry) {
      if (!draftId) {
        setTitle('');
        setContent({ type: 'doc', content: [{ type: 'paragraph' }] });
        setMood(null);
        setEnergy(null);
        setTags([]);
        loadedAt.current = null;
      }
      return;
    }
    if (typing.current) return;
    setDraftId(liveEntry.id);
    setTitle(liveEntry.title);
    setContent(liveEntry.content ?? { type: 'doc', content: [{ type: 'paragraph' }] });
    setMood(liveEntry.mood);
    setEnergy(liveEntry.energy ?? null);
    setTags(liveEntry.tags);
    loadedAt.current = liveEntry.updatedAt;
  }, [liveEntry, draftId]);

  useEffect(() => {
    if (!liveEntry?.updatedAt || !loadedAt.current || typing.current) return;
    if (liveEntry.updatedAt > loadedAt.current) {
      showToast('Entry updated in another tab — loaded latest version.');
      setTitle(liveEntry.title);
      setContent(liveEntry.content);
      setMood(liveEntry.mood);
      setEnergy(liveEntry.energy ?? null);
      setTags(liveEntry.tags);
      loadedAt.current = liveEntry.updatedAt;
    }
  }, [liveEntry, showToast]);

  const persist = useCallback(
    async (payload: SavePayload) => {
      if (!spaceId) return;
      let id = entryId;
      setSaveStatus('saving');
      try {
        if (!id) {
          const date = targetDate ?? todayYmd();
          const row = await entriesRepo.create({
            spaceId,
            date,
            kind: freeId ? 'free' : 'daily',
            title: payload.title,
            content: payload.content as Entry['content'],
            mood: payload.mood,
            energy: payload.energy,
            tags: payload.tags,
          });
          id = row.id;
          setDraftId(id);
          if (freeId) void navigate(`/journal/e/${id}`, { replace: true });
        } else {
          const row = await entriesRepo.update(id, {
            title: payload.title,
            content: payload.content as Entry['content'],
            mood: payload.mood,
            energy: payload.energy,
            tags: payload.tags,
          });
          loadedAt.current = row.updatedAt;
          void snapshotsRepo.maybeSnapshot(id, payload.title, payload.content);
        }
        setSaveStatus('saved', new Date().toISOString());
      } catch (err) {
        console.error(err);
        setSaveStatus('idle');
      }
    },
    [spaceId, entryId, targetDate, freeId, navigate, setSaveStatus],
  );

  const { schedule, flush } = useDebouncedSave(persist, AUTOSAVE_MS);

  const queueSave = useCallback(
    (patch?: Partial<SavePayload>) => {
      typing.current = true;
      const payload = {
        title: patch?.title ?? title,
        content: patch?.content ?? content,
        mood: patch?.mood !== undefined ? patch.mood : mood,
        energy: patch?.energy !== undefined ? patch.energy : energy,
        tags: patch?.tags ?? tags,
      };
      schedule(payload);
      window.setTimeout(() => {
        typing.current = false;
      }, AUTOSAVE_MS + 100);
    },
    [schedule, title, content, mood, energy, tags],
  );

  const ensureEntryOnFirstKey = useCallback(() => {
    if (entryId || !spaceId) return;
    void persist({
      title: title || 'Untitled',
      content,
      mood,
      energy,
      tags,
    });
  }, [entryId, spaceId, persist, title, content, mood, energy, tags]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key === 'ArrowLeft' && targetDate) {
        e.preventDefault();
        void navigate(`/journal/${addDays(targetDate, -1)}`);
      }
      if (e.altKey && e.key === 'ArrowRight' && targetDate) {
        e.preventDefault();
        void navigate(`/journal/${addDays(targetDate, 1)}`);
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        void navigate('/journal');
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void flush();
        editorBridge.current?.forceSave();
      }
      if (e.key === 'F11') {
        e.preventDefault();
        setFocusMode(!focusMode);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, targetDate, flush, focusMode, setFocusMode]);

  useEffect(() => () => void flush(), [flush]);

  useEffect(() => {
    void flush();
  }, [location.pathname, flush]);

  const selectedDate = targetDate ?? liveEntry?.date ?? todayYmd();

  return (
    <div
      className={cn(
        'grid h-full min-h-0 gap-3',
        focusMode
          ? 'grid-cols-1'
          : 'max-lg:grid-cols-1 lg:grid-cols-[minmax(12rem,16rem)_minmax(0,1fr)_minmax(10rem,14rem)]',
      )}
    >
      {!focusMode ? (
        <aside className="flex min-h-0 flex-col gap-3 rounded-xl bg-s1 p-3 max-lg:max-h-64">
          <Input
            placeholder="Search entries…"
            value={listFilter.query}
            onChange={(e) => setListFilter({ query: e.target.value })}
            className="h-8 text-sm"
          />
          <JournalCalendar
            month={month}
            entries={allEntries}
            selectedDate={selectedDate}
            onMonthChange={setMonth}
          />
          <JournalEntryList
            entries={allEntries}
            activeDate={selectedDate}
            activeEntryId={entryId ?? undefined}
            filter={listFilter}
          />
        </aside>
      ) : null}

      <main className="relative flex min-h-0 min-w-0 flex-col overflow-auto rounded-xl bg-s1 p-4">
        <header className="mb-3 flex flex-wrap items-center gap-3 text-sm text-tx-3">
          <span className="rounded-full bg-s2 px-2 py-0.5 text-xs">✎ Journal</span>
          <span>
            {space?.name ?? 'Space'}
            {targetDate ? ` · ${targetDate}` : freeId ? ' · Free entry' : ''}
          </span>
          <span className="ml-auto">
            {saveStatus === 'saving'
              ? 'Saving…'
              : saveStatus === 'saved'
                ? `Saved · ${formatSaveTime(savedAt)}`
                : null}
          </span>
          <button type="button" className="text-xs hover:text-tx" onClick={() => setFocusMode(!focusMode)}>
            {focusMode ? 'Exit focus' : 'Focus'}
          </button>
          {!focusMode ? (
            <button type="button" className="text-xs hover:text-tx" onClick={toggleRail}>
              {railOpen ? 'Hide rail' : 'Show rail'}
            </button>
          ) : null}
        </header>

        {!promptDismissed && !liveEntry?.plainText ? (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-line bg-s2 px-3 py-2 text-sm">
            <span className="text-tx-2">{JOURNAL_PROMPTS[promptIndex % JOURNAL_PROMPTS.length]}</span>
            <button type="button" className="ml-auto text-xs text-tx-3" onClick={dismissPrompt}>
              Dismiss
            </button>
            <button
              type="button"
              className="text-xs text-accent"
              onClick={() => shufflePrompt(JOURNAL_PROMPTS.length)}
            >
              Shuffle
            </button>
          </div>
        ) : null}

        <Suspense fallback={<p className="text-tx-3">Loading editor…</p>}>
          <JournalEditor
            spaceId={spaceId}
            title={title}
            content={content}
            editable
            onTitleChange={(t) => {
              setTitle(t);
              queueSave({ title: t });
            }}
            onDocChange={(c) => {
              setContent(c);
              queueSave({ content: c });
            }}
            onFirstKeystroke={ensureEntryOnFirstKey}
            bridgeRef={editorBridge}
            focusMode={focusMode}
            typewriterScroll={typewriterScroll}
          />
        </Suspense>
      </main>

      {!focusMode && railOpen ? (
        <div className="min-h-0 overflow-hidden rounded-xl bg-s1 max-lg:max-h-80">
          <JournalRail
            entry={
              liveEntry ??
              (draftId
                ? ({
                    id: draftId,
                    spaceId,
                    date: selectedDate,
                    kind: freeId ? 'free' : 'daily',
                    title,
                    content: content as Entry['content'],
                    plainText: '',
                    mood,
                    energy,
                    tags,
                    createdAt: '',
                    updatedAt: '',
                    deletedAt: null,
                  } satisfies Entry)
                : null)
            }
            entryId={entryId ?? undefined}
            spaceId={spaceId}
            streak={streak}
            onMood={(m) => {
              setMood(m);
              queueSave({ mood: m });
            }}
            onEnergy={(e) => {
              setEnergy(e);
              queueSave({ energy: e });
            }}
            onRestoreSnapshot={(c, t) => {
              setContent(c);
              setTitle(t);
              void flush();
            }}
          />
        </div>
      ) : null}
    </div>
  );
}