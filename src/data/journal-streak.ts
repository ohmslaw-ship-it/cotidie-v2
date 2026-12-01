import { todayYmd } from './ids';

function addDays(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y!, m! - 1, d!);
  dt.setDate(dt.getDate() + delta);
  return todayYmd(dt);
}

/** Consecutive daily-entry days ending today, or yesterday when today has no entry. */
export function journalStreakFromDates(dates: string[]): number {
  const set = new Set(dates);
  const today = todayYmd();
  let cursor = set.has(today) ? today : addDays(today, -1);
  if (!set.has(cursor)) return 0;
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}