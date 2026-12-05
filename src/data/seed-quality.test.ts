import { beforeEach, describe, expect, it } from 'vitest';

import { clearAllData } from './backup';
import { db } from './db';
import { todayYmd } from './ids';
import { generateSampleData } from './seed';
import { journalStreakFromDates } from './journal-streak';

beforeEach(async () => {
  await clearAllData();
});

describe('seed quality', () => {
  it('gives each space at least 5 tasks due today (incl. some done)', async () => {
    await generateSampleData({ days: 90 });
    const today = todayYmd();
    const spaces = await db.spaces.toArray();
    for (const space of spaces) {
      const dueToday = await db.tasks
        .where('spaceId')
        .equals(space.id)
        .filter((t) => t.deletedAt == null && t.dueDate === today)
        .toArray();
      expect(dueToday.length).toBeGreaterThanOrEqual(5);
      expect(dueToday.some((t) => t.status === 'done')).toBe(true);
      expect(dueToday.some((t) => t.status !== 'done')).toBe(true);
    }
  });

  it('has streak at least 20 for Life after seed', async () => {
    await generateSampleData({ days: 90 });
    const life = (await db.spaces.orderBy('order').toArray())[0]!;
    const rows = await db.entries.where('spaceId').equals(life.id).toArray();
    const streak = journalStreakFromDates(rows.map((e) => e.date).filter(Boolean));
    expect(streak).toBeGreaterThanOrEqual(20);
  });

  it('has no duplicate task titles on the same due date in a space', async () => {
    await generateSampleData({ days: 45 });
    const tasks = await db.tasks.toArray();
    const titlesBySpaceDay = new Map<string, Set<string>>();
    for (const t of tasks) {
      if (!t.dueDate) continue;
      const dayKey = `${t.spaceId}:${t.dueDate}`;
      let set = titlesBySpaceDay.get(dayKey);
      if (!set) {
        set = new Set();
        titlesBySpaceDay.set(dayKey, set);
      }
      expect(set.has(t.title)).toBe(false);
      set.add(t.title);
    }
  });
});