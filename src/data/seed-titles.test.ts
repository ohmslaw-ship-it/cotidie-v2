import { beforeEach, describe, expect, it } from 'vitest';

import { clearAllData } from './backup';
import { db } from './db';
import { generateSampleData } from './seed';

beforeEach(async () => {
  await clearAllData();
});

describe('seed titles', () => {
  it('has no · extra task suffixes or duplicate note titles', async () => {
    await generateSampleData({ days: 45 });
    const tasks = await db.tasks.toArray();
    for (const t of tasks) {
      expect(t.title).not.toMatch(/· extra/);
      expect(t.title).not.toMatch(/:today:\d+$/);
      expect(t.title).not.toMatch(/Focus block/i);
    }
    const notes = await db.notes.toArray();
    const titles = new Set<string>();
    for (const n of notes) {
      expect(n.title).not.toMatch(/\(\d+\)\s*$/);
      expect(titles.has(n.title)).toBe(false);
      titles.add(n.title);
    }
  });
});