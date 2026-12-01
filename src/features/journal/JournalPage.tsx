import { useLiveQuery } from 'dexie-react-hooks';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { useUiStore } from '@/app/ui-store';
import { Input } from '@/components/ui';
import { db } from '@/data/db';
import { hasSubstantiveContent } from '@/data/entry-content';
import { todayYmd } from '@/data/ids';
import { docPlainText } from '@/data/plain-text';
import { useEntries, useJournalStreak, useSpace } from '@/data/hooks';
import { entriesRepo } from '@/data/repos/entries';
import { snapshotsRepo } from '@/data/repos/snapshots';
import type { Entry } from '@/data/types';
import { JournalCalendar } from '@/features/journal/JournalCalendar';
import { JournalEntryList } from '@/features/journal/JournalEntryList';
import { JournalRail } from '@/features/journal/JournalRail';
import { formatWordCount, journalReadingMinutes } from '@/features/journal/format';
import { JOURNAL_PROMPTS } from '@/features/journal/journal-prompts';
import {
  buildSessionKey,
  monthFromYmd,
  stateFromEntry,
  type JournalEditorState,
} from '@/features/journal/journal-session';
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

function wordCount(content: unknown, title: string): number {
  return docPlainText(content, title).trim().split(/\s+/).filter(Boolean).length;
}

type SaveTarget = {
  sessionKey: string;
  spaceId: string;
  date: string;
  freeId?: string;
  entryId: string | null;
};

export function JournalPage() {
  const { date: dateParam, entryId: freeId } = useParams<{ date?: string; entryId?: string }>();
  const navigate = useNavigate();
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

  const sessionKey = useMemo(
    () => (spaceId ? buildSessionKey(spaceId, { freeEntryId: freeId, date: targetDate }) : ''),
    [spaceId, freeId, targetDate],
  );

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

  const [editorState, setEditorState] = useState<JournalEditorState>(() => stateFromEntry(null));
  const loadedSession = useRef<string | null>(null);
  const typing = useRef(false);
  const editorBridge = useRef<EditorBridge | null>(null);
  const payloadRef = useRef<SavePayload>({
    title: '',
    content: null,
    mood: null,
    energy: null,
    tags: [],
  });
  const saveTargetRef = useRef<SaveTarget | null>(null);

  const selectedDate = targetDate ?? liveEntry?.date ?? todayYmd();
  const [browseMonth, setBrowseMonth] = useState<Date | null>(null);
  const calendarMonth = browseMonth ?? monthFromYmd(selectedDate);
  useEffect(() => {
    setBrowseMonth(null);
  }, [selectedDate]);

  const syncPayloadRef = useCallback((state: JournalEditorState) => {
    payloadRef.current = {
      title: state.title,
      content: state.content,
      mood: state.mood,
      energy: state.energy,
      tags: state.tags,
    };
    saveTargetRef.current = spaceId
      ? {
          sessionKey,
          spaceId,
          date: selectedDate,
          freeId,
          entryId: state.entryId,
        }
      : null;
  }, [spaceId, sessionKey, selectedDate, freeId]);

  useEffect(() => {
    syncPayloadRef(editorState);
  }, [editorState, syncPayloadRef]);

  useEffect(() => {
    if (!spaceId || !sessionKey || liveEntry === undefined) return;
    if (loadedSession.current === sessionKey) return;
    const next = stateFromEntry(liveEntry ?? null);
    loadedSession.current = sessionKey;
    typing.current = false;
    setEditorState(next);
    setSaveStatus('idle');
  }, [liveEntry, sessionKey, spaceId, setSaveStatus]);

  useEffect(() => {
    if (!liveEntry?.updatedAt || !editorState.loadedAt || typing.current) return;
    if (liveEntry.updatedAt > editorState.loadedAt && loadedSession.current === sessionKey) {
      showToast('Entry updated in another tab — loaded latest version.');
      setEditorState(stateFromEntry(liveEntry));
    }
  }, [liveEntry, editorState.loadedAt, sessionKey, showToast]);

  const persistTarget = useCallback(
    async (target: SaveTarget, payload: SavePayload) => {
      if (!target.spaceId) return null;
      const substantive = hasSubstantiveContent(payload.content, payload.title);
      const moodOrMeta = payload.mood != null || payload.energy != null;

      if (target.freeId) {
        const id = target.entryId ?? target.freeId;
        if (!substantive && !moodOrMeta && id === target.freeId && !liveEntry) return null;
        if (target.entryId || substantive || moodOrMeta) {
          setSaveStatus('saving');
          try {
            const row = await entriesRepo.update(id, {
              title: payload.title,
              content: payload.content as Entry['content'],
              mood: payload.mood,
              energy: payload.energy,
              tags: payload.tags,
            });
            void snapshotsRepo.maybeSnapshot(row.id, payload.title, payload.content);
            setSaveStatus('saved', new Date().toISOString());
            return row;
          } catch (err) {
            console.error(err);
            setSaveStatus('idle');
            return null;
          }
        }
        return null;
      }

      if (!substantive && !target.entryId && !moodOrMeta) return null;

      setSaveStatus('saving');
      try {
        const row = await entriesRepo.saveDailySession(target.spaceId, target.date, {
          entryId: target.entryId,
          title: payload.title,
          content: payload.content as Entry['content'],
          mood: payload.mood,
          energy: payload.energy,
          tags: payload.tags,
        });
        if (row) {
          void snapshotsRepo.maybeSnapshot(row.id, payload.title, payload.content);
          setSaveStatus('saved', new Date().toISOString());
        } else {
          setSaveStatus('idle');
        }
        return row;
      } catch (err) {
        console.error(err);
        setSaveStatus('idle');
        return null;
      }
    },
    [liveEntry, setSaveStatus],
  );

  const persist = useCallback(async () => {
    const target = saveTargetRef.current;
    if (!target) return;
    const payload = payloadRef.current;
    const row = await persistTarget(target, payload);
    if (row && loadedSession.current === target.sessionKey) {
      setEditorState((s) => ({
        ...s,
        entryId: row.id,
        loadedAt: row.updatedAt,
      }));
    }
  }, [persistTarget]);

  const { schedule, flush } = useDebouncedSave(persist, AUTOSAVE_MS);

  const queueSave = useCallback(
    (patch?: Partial<SavePayload>) => {
      const merged = {
        title: patch?.title ?? editorState.title,
        content: patch?.content ?? editorState.content,
        mood: patch?.mood !== undefined ? patch.mood : editorState.mood,
        energy: patch?.energy !== undefined ? patch.energy : editorState.energy,
        tags: patch?.tags ?? editorState.tags,
      };
      payloadRef.current = merged;
      const target = saveTargetRef.current;
      if (!target) return;
      const substantive = hasSubstantiveContent(merged.content, merged.title);
      if (!target.entryId && !substantive) {
        if (patch?.mood !== undefined || patch?.energy !== undefined) return;
        return;
      }
      typing.current = true;
      schedule(merged);
      window.setTimeout(() => {
        typing.current = false;
      }, AUTOSAVE_MS + 100);
    },
    [schedule, editorState],
  );

  useEffect(() => {
    if (!sessionKey) return;
    void flush();
  }, [sessionKey, flush]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key === 'ArrowLeft' && targetDate) {
        e.preventDefault();
        void (async () => {
          await flush();
          void navigate(`/journal/${addDays(targetDate, -1)}`);
        })();
      }
      if (e.altKey && e.key === 'ArrowRight' && targetDate) {
        e.preventDefault();
        void (async () => {
          await flush();
          void navigate(`/journal/${addDays(targetDate, 1)}`);
        })();
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        void navigate('/today');
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void flush();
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

  const words = wordCount(editorState.content, editorState.title);
  const showPrompt =
    !promptDismissed && !hasSubstantiveContent(editorState.content, editorState.title);

  return (
    <div
      className={cn(
        'grid h-full min-h-0 w-full gap-3',
        focusMode
          ? 'grid-cols-1'
          : 'max-lg:grid-cols-1 lg:grid-cols-[minmax(12rem,16rem)_minmax(0,1fr)_17.5rem]',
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
            month={calendarMonth}
            entries={allEntries}
            selectedDate={selectedDate}
            onMonthChange={setBrowseMonth}
          />
          <JournalEntryList
            entries={allEntries}
            activeDate={selectedDate}
            activeEntryId={editorState.entryId ?? undefined}
            filter={listFilter}
          />
        </aside>
      ) : null}

      <main className="relative flex min-h-0 min-w-0 flex-col overflow-auto rounded-xl bg-s1 lg:col-span-1">
        <div className="mx-auto flex w-full min-h-0 max-w-[72ch] flex-1 flex-col px-4 py-4">
          <header className="mb-2 flex flex-wrap items-center gap-3 text-sm text-tx-3">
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

          {showPrompt ? (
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

          <p className="text-meta mb-3 font-mono text-[0.68rem] tracking-wide text-tx-3">
            {formatWordCount(words)} WORDS · ~{journalReadingMinutes(words)} MIN READ
            {editorState.mood ? ` · 🙂 ${editorState.mood}/5` : ''}
          </p>

          <Suspense fallback={<p className="text-tx-3">Loading editor…</p>}>
            <JournalEditor
              key={sessionKey}
              sessionKey={sessionKey}
              spaceId={spaceId}
              title={editorState.title}
              content={editorState.content}
              editable
              onTitleChange={(t) => {
                setEditorState((s) => ({ ...s, title: t }));
                queueSave({ title: t });
              }}
              onDocChange={(c) => {
                setEditorState((s) => ({ ...s, content: c }));
                queueSave({ content: c });
              }}
              onBeforeNavigate={flush}
              bridgeRef={editorBridge}
              focusMode={focusMode}
              typewriterScroll={typewriterScroll}
              journalDate={selectedDate}
            />
          </Suspense>
        </div>
      </main>

      {!focusMode && railOpen ? (
        <div className="min-h-0 w-[17.5rem] shrink-0 overflow-hidden rounded-xl bg-s1 max-lg:max-h-80 max-lg:w-full">
          <JournalRail
            entry={
              liveEntry ??
              (editorState.entryId
                ? ({
                    id: editorState.entryId,
                    spaceId,
                    date: selectedDate,
                    kind: freeId ? 'free' : 'daily',
                    title: editorState.title,
                    content: editorState.content as Entry['content'],
                    plainText: docPlainText(editorState.content, editorState.title),
                    mood: editorState.mood,
                    energy: editorState.energy,
                    tags: editorState.tags,
                    createdAt: '',
                    updatedAt: '',
                    deletedAt: null,
                  } satisfies Entry)
                : null)
            }
            entryId={editorState.entryId ?? undefined}
            spaceId={spaceId}
            streak={streak}
            onMood={(m) => {
              setEditorState((s) => ({ ...s, mood: m }));
              queueSave({ mood: m });
            }}
            onEnergy={(e) => {
              setEditorState((s) => ({ ...s, energy: e }));
              queueSave({ energy: e });
            }}
            onRestoreSnapshot={(c, t) => {
              setEditorState((s) => ({ ...s, content: c, title: t }));
              void flush();
            }}
          />
        </div>
      ) : null}
    </div>
  );
}