import { db } from '../db';
import type { EntrySnapshot } from '../types';
import { makeId, onFirstWrite } from './helpers';

export const SNAPSHOT_RETENTION = 20;

async function pruneSnapshots(entryId: string): Promise<void> {
  const all = await db.entrySnapshots.where('entryId').equals(entryId).toArray();
  if (all.length <= SNAPSHOT_RETENTION) return;
  all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const excess = all.length - SNAPSHOT_RETENTION;
  const doomed = all.slice(0, excess);
  await db.entrySnapshots.bulkDelete(doomed.map((s) => s.id));
}

export const snapshotsRepo = {
  async maybeSnapshot(entryId: string, title: string, content: unknown): Promise<void> {
    await onFirstWrite();
    const recent = await db.entrySnapshots
      .where('[entryId+createdAt]')
      .between([entryId, ''], [entryId, '\uffff'])
      .reverse()
      .first();

    const now = new Date().toISOString();
    if (recent) {
      const age = Date.now() - new Date(recent.createdAt).getTime();
      if (age < 5 * 60 * 1000) return;
    }

    const row: EntrySnapshot = {
      id: makeId(),
      entryId,
      title,
      content: content as EntrySnapshot['content'],
      createdAt: now,
    };
    await db.entrySnapshots.add(row);

    await pruneSnapshots(entryId);
  },

  async prune(entryId: string): Promise<void> {
    await pruneSnapshots(entryId);
  },

  async list(entryId: string): Promise<EntrySnapshot[]> {
    const rows = await db.entrySnapshots.where('entryId').equals(entryId).toArray();
    rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return rows;
  },

  async hardDelete(id: string): Promise<void> {
    await db.entrySnapshots.delete(id);
  },
};