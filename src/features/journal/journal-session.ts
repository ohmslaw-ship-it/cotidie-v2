import type { Entry } from '@/data/types';
import { EMPTY_DOC } from '@/data/entry-content';

export type JournalSessionKey = string;

export function buildSessionKey(
  spaceId: string,
  opts: { freeEntryId?: string; date?: string | null },
): JournalSessionKey {
  if (opts.freeEntryId) return `${spaceId}:free:${opts.freeEntryId}`;
  return `${spaceId}:daily:${opts.date ?? 'today'}`;
}

export type JournalEditorState = {
  entryId: string | null;
  title: string;
  content: unknown;
  mood: number | null;
  energy: number | null;
  tags: string[];
  loadedAt: string | null;
};

export function stateFromEntry(entry: Entry | null | undefined): JournalEditorState {
  if (!entry) {
    return {
      entryId: null,
      title: '',
      content: { ...EMPTY_DOC, content: [...EMPTY_DOC.content] },
      mood: null,
      energy: null,
      tags: [],
      loadedAt: null,
    };
  }
  return {
    entryId: entry.id,
    title: entry.title,
    content: entry.content ?? { ...EMPTY_DOC, content: [...EMPTY_DOC.content] },
    mood: entry.mood,
    energy: entry.energy ?? null,
    tags: entry.tags,
    loadedAt: entry.updatedAt,
  };
}

export function monthFromYmd(ymd: string): Date {
  const [y, m] = ymd.split('-').map(Number);
  return new Date(y!, m! - 1, 1);
}