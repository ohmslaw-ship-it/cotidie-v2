import { beforeEach, describe, expect, it } from 'vitest';

import { clearAllData } from './backup';
import { rebuildSearchIndex, search } from './search';
import { notesRepo } from './repos/notes';
import { spacesRepo } from './repos/spaces';
import { generateSampleData } from './seed';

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

  it('finds gym after sample seed', async () => {
    await generateSampleData({ days: 30 });
    await rebuildSearchIndex();
    const hits = await search('gym', { limit: 10 });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.some((h) => /gym/i.test(`${h.title} ${h.snippet}`))).toBe(true);
  });
});