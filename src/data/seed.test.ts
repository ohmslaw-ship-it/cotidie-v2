import { beforeEach, describe, expect, it } from 'vitest';

import { clearAllData } from './backup';
import { db } from './db';
import { generateSampleData } from './seed';

beforeEach(async () => {
  await clearAllData();
});

describe('seed', () => {
  it('creates expected sample volumes', async () => {
    await generateSampleData({ days: 90 });
    expect(await db.spaces.count()).toBe(3);
    expect(await db.entries.count()).toBeGreaterThan(100);
    expect(await db.notes.count()).toBe(40);
    expect(await db.tasks.count()).toBeGreaterThanOrEqual(120);
    expect(await db.habits.count()).toBe(6);
    expect(await db.projects.count()).toBe(4);
    expect(await db.links.count()).toBeGreaterThanOrEqual(140);
    expect(await db.links.count()).toBeLessThanOrEqual(150);
  });
});