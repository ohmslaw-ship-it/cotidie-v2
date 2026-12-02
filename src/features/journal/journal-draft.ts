import type { SavePayload } from '@/features/journal/useJournalAutosave';

const PREFIX = 'cotidie.draft:';

export type StoredDraft = {
  updatedAt: string;
  payload: SavePayload;
};

export function draftStorageKey(sessionKey: string): string {
  return `${PREFIX}${sessionKey}`;
}

export function writeDraft(sessionKey: string, payload: SavePayload): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const row: StoredDraft = {
      updatedAt: new Date().toISOString(),
      payload,
    };
    localStorage.setItem(draftStorageKey(sessionKey), JSON.stringify(row));
  } catch {
    // quota / private mode
  }
}

export function readDraft(sessionKey: string): StoredDraft | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(draftStorageKey(sessionKey));
    if (!raw) return null;
    return JSON.parse(raw) as StoredDraft;
  } catch {
    return null;
  }
}

export function clearDraft(sessionKey: string): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(draftStorageKey(sessionKey));
  } catch {
    // ignore
  }
}

export function isDraftNewerThanEntry(draft: StoredDraft, entryUpdatedAt: string | null | undefined): boolean {
  if (!entryUpdatedAt) return true;
  return draft.updatedAt > entryUpdatedAt;
}