import { beforeEach, describe, expect, it } from 'vitest';

import { clearAllData } from './backup';
import { db } from './db';
import { generateSampleData } from './seed';

beforeEach(async () => {
  await clearAllData();
});

describe('seed task uniqueness', () => {
  it('has no duplicate task titles on the same day in a space', async () => {
    await generateSampleData({ days: 30 });
    const tasks = await db.tasks.toArray();
    const byDay = new Map<string, Set<string>>();
    for (const t of tasks) {
      if (!t.dueDate) continue;
      const key = `${t.spaceId}:${t.dueDate}`;
      let set = byDay.get(key);
      if (!set) {
        set = new Set();
        byDay.set(key, set);
      }
      expect(set.has(t.title)).toBe(false);
      set.add(t.title);
    }
  });
});