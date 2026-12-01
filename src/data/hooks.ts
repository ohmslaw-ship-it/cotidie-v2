import { useLiveQuery } from 'dexie-react-hooks';

import { db } from './db';
import { todayYmd } from './ids';
import type { LinkEntityType, Task, TaskStatus } from './types';

export function useSpaces() {
  return useLiveQuery(
    () => db.spaces.filter((s) => s.archivedAt == null).sortBy('order'),
    [],
    [],
  );
}

export function useSpace(id: string | undefined) {
  return useLiveQuery(() => (id ? db.spaces.get(id) : undefined), [id]);
}

export function useTodayEntry(spaceId: string | undefined) {
  const today = todayYmd();
  return useLiveQuery(
    () =>
      spaceId
        ? db.entries
            .where('[spaceId+date]')
            .equals([spaceId, today])
            .filter((e) => e.kind === 'daily' && e.deletedAt == null)
            .first()
        : undefined,
    [spaceId, today],
  );
}

export function useEntries(
  spaceId: string | undefined,
  range?: { from?: string; to?: string },
) {
  return useLiveQuery(async () => {
    if (!spaceId) return [];
    let rows = await db.entries.where('spaceId').equals(spaceId).toArray();
    rows = rows.filter((e) => e.deletedAt == null);
    if (range?.from) rows = rows.filter((e) => e.date >= range.from!);
    if (range?.to) rows = rows.filter((e) => e.date <= range.to!);
    rows.sort((a, b) => b.date.localeCompare(a.date));
    return rows;
  }, [spaceId, range?.from, range?.to]);
}

export function useNotes(spaceId: string | undefined) {
  return useLiveQuery(async () => {
    if (!spaceId) return [];
    const rows = await db.notes
      .where('[spaceId+updatedAt]')
      .between([spaceId, ''], [spaceId, '\uffff'])
      .reverse()
      .toArray();
    return rows.filter((n) => n.deletedAt == null);
  }, [spaceId]);
}

export function useTasks(
  spaceId: string | undefined,
  filters?: { status?: TaskStatus; due?: 'today' | 'overdue' | 'any' },
) {
  const today = todayYmd();
  return useLiveQuery(
    async () => {
      if (!spaceId) return [] as Task[];
      let rows: Task[];
      if (filters?.status) {
        rows = await db.tasks
          .where('[spaceId+status]')
          .equals([spaceId, filters.status])
          .toArray();
      } else {
        rows = await db.tasks.where('spaceId').equals(spaceId).toArray();
      }
      rows = rows.filter((t) => t.deletedAt == null);
      if (filters?.due === 'today') {
        rows = rows.filter((t) => t.dueDate === today && t.status !== 'done');
      } else if (filters?.due === 'overdue') {
        rows = rows.filter((t) => t.dueDate && t.dueDate < today && t.status !== 'done');
      }
      rows.sort((a, b) => a.order - b.order);
      return rows;
    },
    [spaceId, filters?.status, filters?.due, today],
    [] as Task[],
  );
}

export function useTodayTasks(spaceId: string | undefined) {
  return useTasks(spaceId, { due: 'today' }) ?? [];
}

/** All tasks dated today in this space, including completed (for Today tile + sidebar). */
export function useAllTasksDueToday(spaceId: string | undefined) {
  const today = todayYmd();
  return useLiveQuery(
    async () => {
      if (!spaceId) return [] as Task[];
      const rows = await db.tasks.where('spaceId').equals(spaceId).toArray();
      const filtered = rows
        .filter((t) => t.deletedAt == null && t.dueDate === today)
        .sort((a, b) => {
          const aDone = a.status === 'done';
          const bDone = b.status === 'done';
          if (aDone !== bDone) return aDone ? 1 : -1;
          const ta = a.dueTime ?? '99:99';
          const tb = b.dueTime ?? '99:99';
          return ta.localeCompare(tb) || a.order - b.order;
        });
      return filtered;
    },
    [spaceId, today],
    [] as Task[],
  );
}

/** Today's timed items for the Up next timeline. */
export function useUpNextToday(spaceId: string | undefined) {
  const today = todayYmd();
  return useLiveQuery(
    async () => {
      if (!spaceId) return [] as Task[];
      const rows = await db.tasks.where('spaceId').equals(spaceId).toArray();
      return rows
        .filter(
          (t) =>
            t.deletedAt == null &&
            t.dueDate === today &&
            t.dueTime != null &&
            t.status !== 'done',
        )
        .sort((a, b) => (a.dueTime ?? '').localeCompare(b.dueTime ?? ''));
    },
    [spaceId, today],
    [] as Task[],
  );
}

export function useOnThisDayEntries(spaceId: string | undefined) {
  const today = todayYmd();
  const md = today.slice(5);
  return useLiveQuery(
    async () => {
      if (!spaceId) return [];
      const rows = await db.entries
        .where('spaceId')
        .equals(spaceId)
        .filter((e) => e.deletedAt == null && e.kind === 'daily')
        .toArray();
      return rows
        .filter((e) => e.date.slice(5) === md && e.date < today)
        .sort((a, b) => b.date.localeCompare(a.date));
    },
    [spaceId, today, md],
    [],
  );
}

function journalWordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function heatLevelFromWords(words: number): number {
  if (words === 0) return 0;
  if (words < 60) return 1;
  if (words < 140) return 2;
  if (words < 280) return 3;
  return 4;
}

/** Column-major heat levels (7 rows × `weeks` cols) for CSS grid-auto-flow: column. */
export function useJournalHeatmap(spaceId: string | undefined, weeks = 10) {
  const today = todayYmd();
  return useLiveQuery(
    async () => {
      if (!spaceId) return [] as number[];
      const end = new Date();
      const start = new Date(end);
      start.setDate(start.getDate() - weeks * 7 + 1);
      start.setDate(start.getDate() - start.getDay());
      const from = todayYmd(start);
      const rows = await db.entries
        .where('spaceId')
        .equals(spaceId)
        .filter((e) => e.deletedAt == null && e.kind === 'daily' && e.date >= from)
        .toArray();
      const wordsByDate = new Map<string, number>();
      for (const e of rows) {
        const w = journalWordCount(e.plainText);
        wordsByDate.set(e.date, (wordsByDate.get(e.date) ?? 0) + w);
      }
      const out: number[] = [];
      const colStart = new Date(start);
      for (let w = 0; w < weeks; w++) {
        for (let dow = 0; dow < 7; dow++) {
          const d = new Date(colStart);
          d.setDate(colStart.getDate() + w * 7 + dow);
          if (d > end) {
            out.push(0);
            continue;
          }
          const ymd = todayYmd(d);
          out.push(heatLevelFromWords(wordsByDate.get(ymd) ?? 0));
        }
      }
      return out;
    },
    [spaceId, today, weeks],
    [],
  );
}

export function useHabitStreaks(spaceId: string | undefined) {
  const today = todayYmd();
  return useLiveQuery(
    async () => {
      if (!spaceId) return new Map<string, number>();
      const habits = await db.habits
        .where('spaceId')
        .equals(spaceId)
        .filter((h) => h.archivedAt == null)
        .toArray();
      const map = new Map<string, number>();
      for (const h of habits) {
        const logs = await db.habitLogs.where('habitId').equals(h.id).toArray();
        const ok = new Set(logs.filter((l) => l.value >= h.target).map((l) => l.date));
        let streak = 0;
        const d = new Date();
        for (;;) {
          const ymd = todayYmd(d);
          if (!ok.has(ymd)) break;
          streak += 1;
          d.setDate(d.getDate() - 1);
        }
        map.set(h.id, streak);
      }
      return map;
    },
    [spaceId, today],
    new Map<string, number>(),
  );
}

export function useHabits(spaceId: string | undefined) {
  return useLiveQuery(async () => {
    if (!spaceId) return [];
    const rows = await db.habits.where('spaceId').equals(spaceId).toArray();
    return rows.filter((h) => h.archivedAt == null);
  }, [spaceId]);
}

export function useHabitLogs(habitId: string | undefined, range?: { from?: string; to?: string }) {
  return useLiveQuery(async () => {
    if (!habitId) return [];
    let rows = await db.habitLogs.where('habitId').equals(habitId).toArray();
    if (range?.from) rows = rows.filter((r) => r.date >= range.from!);
    if (range?.to) rows = rows.filter((r) => r.date <= range.to!);
    rows.sort((a, b) => a.date.localeCompare(b.date));
    return rows;
  }, [habitId, range?.from, range?.to]);
}

export function useBacklinks(type: LinkEntityType | undefined, id: string | undefined) {
  return useLiveQuery(
    () => (type && id ? db.links.where('[toType+toId]').equals([type, id]).toArray() : []),
    [type, id],
    [],
  );
}

export function useJournalStreak(spaceId: string | undefined) {
  return useLiveQuery(async () => {
    if (!spaceId) return 0;
    const rows = await db.entries
      .where('spaceId')
      .equals(spaceId)
      .filter((e) => e.kind === 'daily' && e.deletedAt == null)
      .toArray();
    const dates = new Set(rows.map((e) => e.date));
    let streak = 0;
    const d = new Date();
    for (;;) {
      const ymd = todayYmd(d);
      if (!dates.has(ymd)) break;
      streak += 1;
      d.setDate(d.getDate() - 1);
    }
    return streak;
  }, [spaceId]);
}

export function useHabitsDoneToday(spaceId: string | undefined) {
  const today = todayYmd();
  return useLiveQuery(async () => {
    if (!spaceId) return { done: 0, total: 0 };
    const habits = await db.habits
      .where('spaceId')
      .equals(spaceId)
      .filter((h) => h.archivedAt == null)
      .toArray();
    if (!habits.length) return { done: 0, total: 0 };
    let done = 0;
    for (const h of habits) {
      const log = await db.habitLogs.where('[habitId+date]').equals([h.id, today]).first();
      if (log && log.value >= h.target) done += 1;
    }
    return { done, total: habits.length };
  }, [spaceId, today]);
}

export function useHabitsLoggedTodayIds(spaceId: string | undefined) {
  const today = todayYmd();
  return useLiveQuery(async () => {
    if (!spaceId) return new Set<string>();
    const habits = await db.habits
      .where('spaceId')
      .equals(spaceId)
      .filter((h) => h.archivedAt == null)
      .toArray();
    const ids = new Set<string>();
    for (const h of habits) {
      const log = await db.habitLogs.where('[habitId+date]').equals([h.id, today]).first();
      if (log && log.value >= h.target) ids.add(h.id);
    }
    return ids;
  }, [spaceId, today], new Set<string>());
}