import type { SavePayload } from '@/features/journal/useJournalAutosave';

export type JournalSaveTarget = {
  sessionKey: string;
  spaceId: string;
  date: string;
  freeId?: string;
  entryId: string | null;
};

export function buildSaveTarget(
  sessionKey: string,
  spaceId: string,
  opts: { date: string; freeId?: string; entryId: string | null },
): JournalSaveTarget {
  return {
    sessionKey,
    spaceId,
    date: opts.date,
    freeId: opts.freeId,
    entryId: opts.entryId,
  };
}

/** True when navigation would poison flush if saveTarget already points at the new session. */
export function saveWouldHitWrongSession(
  target: JournalSaveTarget | null,
  payload: SavePayload,
  sessionKey: string,
): boolean {
  if (!target) return false;
  return target.sessionKey !== sessionKey && hasPayloadToFlush(payload);
}

function hasPayloadToFlush(payload: SavePayload): boolean {
  return Boolean(payload.title?.trim()) || JSON.stringify(payload.content ?? null).length > 40;
}