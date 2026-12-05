import { useLiveQuery } from 'dexie-react-hooks';
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
import { JournalConflictBar } from '@/features/journal/JournalConflictBar';
import { JournalEntryList } from '@/features/journal/JournalEntryList';
import { JournalRail } from '@/features/journal/JournalRail';
import { formatWordCount, journalReadingMinutes } from '@/features/journal/format';
import { JOURNAL_PROMPTS } from '@/features/journal/journal-prompts';
import {
  isOwnWrite,
  shouldAutoApplyRemote,
  shouldIgnoreLiveQueryUpdate,
  shouldOfferConflictUi,
} from '@/features/journal/journal-remote-sync';
import { buildSaveTarget, type JournalSaveTarget } from '@/features/journal/save-target';
import { resolveBroadcastEntryUpdate } from '@/features/journal/journal-bc';
import {
  clearDraft,
  isDraftNewerThanEntry,
  readDraft,
  writeDraft,
} from '@/features/journal/journal-draft';
import { presentationForSession } from '@/features/journal/journal-presentation';
import {
  buildSessionKey,
  monthFromYmd,
  stateFromEntry,
  type JournalEditorState,
} from '@/features/journal/journal-session';
import { useJournalStore } from '@/features/journal/journal-store';
import type { EditorBridge } from '@/features/journal/JournalEditor';
import { useBackgroundStore } from '@/background/store';
import type { SavePayload } from '@/features/journal/useJournalAutosave';
import { useDebouncedSave, AUTOSAVE_MS } from '@/features/journal/useJournalAutosave';
import { getTabClientId } from '@/lib/tab-client';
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

const JOURNAL_BC = 'cotidie-journal';

export function JournalPage() {
  const { date: dateParam, entryId: freeId } = useParams<{ date?: string; entryId?: string }>();
  const navigate = useNavigate();
  const spaceId = useUiStore((s) => s.spaceId);
  const space = useSpace(spaceId);
  const clientId = useMemo(() => getTabClientId(), []);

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
    if (freeId) return (await db.entries.get(freeId)) ?? null;
    if (!targetDate) return undefined;
    const row = await db.entries
      .where('[spaceId+date]')
      .equals([spaceId, targetDate])
      .filter((e) => e.kind === 'daily' && e.deletedAt == null)
      .first();
    return row ?? null;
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
  const saveTargetRef = useRef<JournalSaveTarget | null>(null);
  const lastSavedRev = useRef(0);
  const dirtyRef = useRef(false);
  const editorFocusedRef = useRef(false);
  const prevSessionKey = useRef(sessionKey);
  const bcRef = useRef<BroadcastChannel | null>(null);
  const bcLocalRef = useRef({
    clientId,
    dirty: false,
    entryId: null as string | null,
    sessionKey: null as string | null,
    remoteConflict: false,
  });
  const [remoteConflict, setRemoteConflict] = useState<Entry | null>(null);
  const forceAfterRevRef = useRef<number | undefined>(undefined);

  const routeDate = targetDate ?? todayYmd();

  if (loadedSession.current !== null && loadedSession.current !== sessionKey) {
    loadedSession.current = null;
  }

  const visibleEditor = presentationForSession(sessionKey, loadedSession.current, editorState);

  const [browseMonth, setBrowseMonth] = useState<Date | null>(null);
  const calendarMonth = browseMonth ?? monthFromYmd(routeDate);
  useEffect(() => {
    setBrowseMonth(null);
  }, [routeDate]);

  const bindSaveTarget = useCallback(
    (entryId: string | null) => {
      if (!spaceId || !sessionKey) {
        saveTargetRef.current = null;
        return;
      }
      saveTargetRef.current = buildSaveTarget(sessionKey, spaceId, {
        date: routeDate,
        freeId,
        entryId,
      });
    },
    [spaceId, sessionKey, routeDate, freeId],
  );

  useEffect(() => {
    payloadRef.current = {
      title: editorState.title,
      content: editorState.content,
      mood: editorState.mood,
      energy: editorState.energy,
      tags: editorState.tags,
    };
  }, [editorState]);

  useLayoutEffect(() => {
    if (!sessionKey || prevSessionKey.current === sessionKey) return;
    const oldTarget = saveTargetRef.current;
    const oldPayload = { ...payloadRef.current };
  void (async () => {
      if (oldTarget && oldTarget.sessionKey === prevSessionKey.current) {
        await persistTargetRef.current?.(oldTarget, oldPayload);
      }
    })();
    prevSessionKey.current = sessionKey;
    loadedSession.current = null;
    typing.current = false;
    dirtyRef.current = false;
    setRemoteConflict(null);
    setEditorState(stateFromEntry(null));
    bindSaveTarget(null);
    setSaveStatus('idle');
  }, [sessionKey, bindSaveTarget, setSaveStatus]);

  useEffect(() => {
    if (!spaceId || !sessionKey || liveEntry === undefined) return;
    if (loadedSession.current === sessionKey) return;
    if (
      liveEntry &&
      !freeId &&
      targetDate &&
      (liveEntry.spaceId !== spaceId || liveEntry.date !== targetDate)
    ) {
      return;
    }
    if (freeId && liveEntry && liveEntry.id !== freeId) return;
    let next = stateFromEntry(liveEntry ?? null);
    let resumeDraft: ReturnType<typeof readDraft> = null;
    const draft = readDraft(sessionKey);
    if (draft && isDraftNewerThanEntry(draft, liveEntry?.updatedAt)) {
      resumeDraft = draft;
      next = {
        ...next,
        title: draft.payload.title,
        content: draft.payload.content,
        mood: draft.payload.mood ?? next.mood,
        energy: draft.payload.energy ?? next.energy,
        tags: draft.payload.tags.length ? draft.payload.tags : next.tags,
      };
      payloadRef.current = { ...draft.payload };
      dirtyRef.current = true;
    } else {
      dirtyRef.current = false;
    }
    loadedSession.current = sessionKey;
    typing.current = false;
    lastSavedRev.current = liveEntry?.rev ?? 0;
    setEditorState(next);
    bindSaveTarget(next.entryId);
    setSaveStatus('idle');
    if (resumeDraft && saveTargetRef.current) {
      void persistTargetRef.current?.(saveTargetRef.current, resumeDraft.payload);
    }
  }, [liveEntry, sessionKey, spaceId, setSaveStatus, bindSaveTarget, freeId, targetDate]);

  useEffect(() => {
    if (!liveEntry || liveEntry === undefined || loadedSession.current !== sessionKey) return;
    const local = {
      clientId,
      lastSavedRev: lastSavedRev.current,
      dirty: dirtyRef.current,
      editorFocused: editorFocusedRef.current,
    };
    if (shouldIgnoreLiveQueryUpdate(liveEntry, local)) {
      if (isOwnWrite(liveEntry, local) && (liveEntry.rev ?? 0) > lastSavedRev.current) {
        lastSavedRev.current = liveEntry.rev ?? 0;
        setEditorState((s) =>
          s.entryId === liveEntry.id || !s.entryId
            ? { ...s, entryId: liveEntry.id, loadedAt: liveEntry.updatedAt }
            : s,
        );
      }
      return;
    }
    if (shouldAutoApplyRemote(liveEntry, local)) {
      setEditorState(stateFromEntry(liveEntry));
      lastSavedRev.current = liveEntry.rev ?? 0;
      setRemoteConflict(null);
      return;
    }
    if (shouldOfferConflictUi(liveEntry, local)) {
      setRemoteConflict(liveEntry);
    }
  }, [liveEntry, sessionKey, clientId]);

  bcLocalRef.current = {
    clientId,
    dirty: dirtyRef.current,
    entryId: editorState.entryId,
    sessionKey,
    remoteConflict: remoteConflict != null,
  };

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(JOURNAL_BC);
    bcRef.current = ch;
    ch.onmessage = (ev) => {
      const data = ev.data as {
        type?: string;
        clientId?: string;
        entryId?: string;
        rev?: number;
        sessionKey?: string;
      } | null;
      if (data?.type !== 'entry-updated' || !data.entryId || data.rev == null) return;
      const local = bcLocalRef.current;
      const action = resolveBroadcastEntryUpdate(
        {
          type: 'entry-updated',
          entryId: data.entryId,
          rev: data.rev,
          clientId: data.clientId ?? '',
          sessionKey: data.sessionKey,
        },
        local,
      );
      if (action === 'ignore') return;
      void db.entries.get(data.entryId).then((row) => {
        if (!row) return;
        const activeSession = bcLocalRef.current.sessionKey;
        if (action === 'apply' && loadedSession.current === activeSession) {
          setEditorState(stateFromEntry(row));
          lastSavedRev.current = row.rev ?? 0;
          dirtyRef.current = false;
          setRemoteConflict(null);
          return;
        }
        if (action === 'conflict' && loadedSession.current === activeSession) {
          setRemoteConflict(row);
        }
      });
    };
    return () => {
      ch.close();
      bcRef.current = null;
    };
  }, [clientId]);

  const persistTargetRef = useRef<
    (target: JournalSaveTarget, payload: SavePayload) => Promise<Entry | null>
  >(async () => null);

  const persistTarget = useCallback(
    async (target: JournalSaveTarget, payload: SavePayload) => {
      if (!target.spaceId) return null;
      if (remoteConflict) return null;
      if (target.sessionKey !== sessionKey) return null;
      const writeMeta = {
        clientId,
        forceAfterRev: forceAfterRevRef.current,
      };
      const substantive = hasSubstantiveContent(payload.content, payload.title);
      const moodOrMeta = payload.mood != null || payload.energy != null;

      if (target.freeId) {
        const id = target.entryId ?? target.freeId;
        if (!substantive && !moodOrMeta && id === target.freeId && !liveEntry) return null;
        if (target.entryId || substantive || moodOrMeta) {
          setSaveStatus('saving');
          try {
            const row = await entriesRepo.update(
              id,
              {
                title: payload.title,
                content: payload.content as Entry['content'],
                mood: payload.mood,
                energy: payload.energy,
                tags: payload.tags,
              },
              writeMeta,
            );
            forceAfterRevRef.current = undefined;
            void snapshotsRepo.maybeSnapshot(row.id, payload.title, payload.content);
            bcRef.current?.postMessage({
              type: 'entry-updated',
              entryId: row.id,
              clientId,
              rev: row.rev,
              sessionKey: target.sessionKey,
            });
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
        const row = await entriesRepo.saveDailySession(
          target.spaceId,
          target.date,
          {
            entryId: target.entryId,
            title: payload.title,
            content: payload.content as Entry['content'],
            mood: payload.mood,
            energy: payload.energy,
            tags: payload.tags,
          },
          writeMeta,
        );
        if (row) {
          forceAfterRevRef.current = undefined;
          void snapshotsRepo.maybeSnapshot(row.id, payload.title, payload.content);
          bcRef.current?.postMessage({
            type: 'entry-updated',
            entryId: row.id,
            clientId,
            rev: row.rev,
            sessionKey: target.sessionKey,
          });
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
    [liveEntry, setSaveStatus, clientId, remoteConflict, sessionKey],
  );

  persistTargetRef.current = persistTarget;

  const persist = useCallback(async () => {
    const target = saveTargetRef.current;
    if (!target || target.sessionKey !== sessionKey) return;
    const payload = payloadRef.current;
    const row = await persistTarget(target, payload);
    if (row && loadedSession.current === target.sessionKey) {
      clearDraft(sessionKey);
      lastSavedRev.current = row.rev ?? lastSavedRev.current;
      dirtyRef.current = false;
      bindSaveTarget(row.id);
      setEditorState((s) => ({
        ...s,
        entryId: row.id,
        loadedAt: row.updatedAt,
      }));
    }
  }, [persistTarget, sessionKey, bindSaveTarget]);

  const { schedule, flush } = useDebouncedSave(persist, AUTOSAVE_MS);

  const navigateJournal = useCallback(
    async (path: string) => {
      await flush();
      void navigate(path);
    },
    [flush, navigate],
  );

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
      writeDraft(sessionKey, merged);
      bindSaveTarget(editorState.entryId);
      const target = saveTargetRef.current;
      if (!target || target.sessionKey !== sessionKey) return;
      const substantive = hasSubstantiveContent(merged.content, merged.title);
      if (!target.entryId && !substantive) {
        if (patch?.mood !== undefined || patch?.energy !== undefined) return;
        return;
      }
      typing.current = true;
      dirtyRef.current = true;
      schedule(merged);
      window.setTimeout(() => {
        typing.current = false;
      }, AUTOSAVE_MS + 100);
    },
    [schedule, editorState, sessionKey, bindSaveTarget],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key === 'ArrowLeft' && targetDate) {
        e.preventDefault();
        void navigateJournal(`/journal/${addDays(targetDate, -1)}`);
      }
      if (e.altKey && e.key === 'ArrowRight' && targetDate) {
        e.preventDefault();
        void navigateJournal(`/journal/${addDays(targetDate, 1)}`);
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
  }, [navigateJournal, targetDate, flush, navigate, focusMode, setFocusMode]);

  useEffect(() => () => void flush(), [flush]);

  const words = wordCount(visibleEditor.content, visibleEditor.title);
  const showPrompt =
    !promptDismissed && !hasSubstantiveContent(visibleEditor.content, visibleEditor.title);

  return (
    <div
      className={cn(
        'page-gutter grid h-full min-h-0 w-full gap-4 max-md:pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]',
        focusMode
          ? 'grid-cols-1'
          : 'max-lg:grid-cols-1 lg:grid-cols-[minmax(12rem,16rem)_minmax(0,1fr)_17.5rem]',
      )}
    >
      {!focusMode ? (
        <aside className="glass-panel flex min-h-0 flex-col gap-3 rounded-xl bg-s1/0 p-3 max-lg:max-h-64">
          <Input
            placeholder="Search entries…"
            value={listFilter.query}
            onChange={(e) => setListFilter({ query: e.target.value })}
            className="h-8 text-sm"
          />
          <JournalCalendar
            month={calendarMonth}
            entries={allEntries}
            selectedDate={routeDate}
            onMonthChange={setBrowseMonth}
            onNavigate={(path) => void navigateJournal(path)}
          />
          <JournalEntryList
            entries={allEntries}
            activeDate={routeDate}
            activeEntryId={visibleEditor.entryId ?? undefined}
            filter={listFilter}
            onNavigate={(path) => void navigateJournal(path)}
          />
        </aside>
      ) : null}

      <main className="glass-panel relative flex min-h-0 min-w-0 flex-1 flex-col overflow-auto rounded-tile bg-s1/0">
        <div className="header-accent-glow flex w-full min-h-0 flex-1 flex-col py-4">
          <div className="mx-auto flex w-full min-h-0 max-w-[68ch] flex-1 flex-col">
          <header className="mb-3 flex flex-wrap items-center gap-3 text-sm text-tx-3">
            <span className="text-tile-label rounded-chip bg-s2 px-2 py-1 normal-case text-tx-2">
              Journal
            </span>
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

          {remoteConflict ? (
            <JournalConflictBar
              onLoadRemote={() => {
                setEditorState(stateFromEntry(remoteConflict));
                lastSavedRev.current = remoteConflict.rev ?? 0;
                dirtyRef.current = false;
                setRemoteConflict(null);
              }}
              onKeepMine={() => {
                if (remoteConflict?.rev != null) {
                  forceAfterRevRef.current = remoteConflict.rev;
                }
                setRemoteConflict(null);
                void flush();
              }}
            />
          ) : null}

          <Suspense fallback={<p className="text-tx-3">Loading editor…</p>}>
            <JournalEditor
              key={sessionKey}
              sessionKey={sessionKey}
              spaceId={spaceId}
              title={visibleEditor.title}
              content={visibleEditor.content}
              wordMeta={`${formatWordCount(words)} · ~${journalReadingMinutes(words)} min read`}
              editable
              onFocusChange={(focused) => {
                editorFocusedRef.current = focused;
                useBackgroundStore.getState().setJournalEditorFocused(focused);
              }}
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
              journalDate={routeDate}
            />
          </Suspense>
          </div>
        </div>
      </main>

      {!focusMode && railOpen ? (
        <div className="glass-panel min-h-0 w-[17.5rem] shrink-0 overflow-auto rounded-tile bg-s1/0 max-lg:max-h-80 max-lg:w-full max-md:pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))]">
          <JournalRail
            onNavigate={(path) => void navigateJournal(path)}
            entry={
              liveEntry === undefined
                ? null
                : liveEntry ??
                  (editorState.entryId
                    ? ({
                        id: editorState.entryId,
                        spaceId,
                        date: routeDate,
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
                        clientId: '',
                        rev: 0,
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