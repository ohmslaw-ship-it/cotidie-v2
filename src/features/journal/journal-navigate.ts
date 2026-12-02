export function journalDailyPath(date: string): string {
  return `/journal/${date}`;
}

export function journalEntryPath(entryId: string): string {
  return `/journal/e/${entryId}`;
}