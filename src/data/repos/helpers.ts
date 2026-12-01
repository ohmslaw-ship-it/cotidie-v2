import { newId, nowIso } from '../ids';
import { requestStoragePersist } from '../storage-persist';

export async function onFirstWrite(): Promise<void> {
  await requestStoragePersist();
}

export function stamps() {
  const t = nowIso();
  return { createdAt: t, updatedAt: t };
}

export function touch() {
  return { updatedAt: nowIso() };
}

export function makeId() {
  return newId();
}

export function activeOnly<T extends { deletedAt?: string | null }>(
  rows: T[],
  includeDeleted?: boolean,
): T[] {
  if (includeDeleted) return rows;
  return rows.filter((r) => r.deletedAt == null);
}