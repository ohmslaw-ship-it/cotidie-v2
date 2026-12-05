export function formatWordCount(n: number): string {
  return n.toLocaleString('en-US');
}

export function journalReadingMinutes(words: number): number {
  return Math.max(1, Math.round(words / 200));
}

export function formatJournalMeta(words: number, mood: number | null): string {
  const parts: string[] = [`${formatWordCount(words)} words`];
  if (mood) parts.push(`mood ${mood}/5`);
  parts.push(
    new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false }),
  );
  return parts.join(' · ').toUpperCase();
}