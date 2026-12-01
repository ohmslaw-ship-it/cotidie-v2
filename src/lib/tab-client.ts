const STORAGE_KEY = 'cotidie.tabClientId';

let memoryId: string | null = null;

export function getTabClientId(): string {
  if (typeof sessionStorage !== 'undefined') {
    const existing = sessionStorage.getItem(STORAGE_KEY);
    if (existing) return existing;
    const id = crypto.randomUUID();
    sessionStorage.setItem(STORAGE_KEY, id);
    return id;
  }
  memoryId ??= crypto.randomUUID();
  return memoryId;
}