import { beforeEach, describe, expect, it } from 'vitest';

import { clearAllData } from './backup';
import { rebuildSearchIndex, search } from './search';
import { notesRepo } from './repos/notes';
import { spacesRepo } from './repos/spaces';
import { tasksRepo } from './repos/tasks';

beforeEach(async () => {
  await clearAllData();
  await rebuildSearchIndex();
});

describe('search', () => {
  it('ranks title matches', async () => {
    const space = await spacesRepo.create({
      name: 'S',
      icon: 'S',
      color: '#abc',
      order: 0,
    });
    await notesRepo.create({
      spaceId: space.id,
      title: 'Razorpay interview prep',
      content: null,
      tags: ['work'],
      pinned: false,
    });
    await notesRepo.create({
      spaceId: space.id,
      title: 'Groceries',
      content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'razorpay mention in body' }] }] },
      tags: [],
      pinned: false,
    });
    await rebuildSearchIndex();
    const t0 = performance.now();
    const hits = await search('razorpay', { limit: 5 });
    const ms = performance.now() - t0;
    expect(hits[0]?.title).toMatch(/Razorpay/i);
    expect(ms).toBeLessThan(50);
  });

  it('finds gym in task title via prefix match', async () => {
    const space = await spacesRepo.create({
      name: 'Body',
      icon: '♥',
      color: '#e76f7a',
      order: 0,
    });
    await tasksRepo.create({
      spaceId: space.id,
      title: 'Gym — bench & OHP',
      notes: 'Gold’s Gym Baner, 07:00',
      status: 'todo',
      priority: 1,
      dueDate: null,
      dueTime: '07:00',
      projectId: null,
      order: 0,
      tags: ['health'],
    });
    await rebuildSearchIndex();
    const hits = await search('gym', { limit: 10 });
    expect(hits.some((h) => /gym/i.test(h.title))).toBe(true);
  });
});