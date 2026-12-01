import { beforeEach, describe, expect, it } from 'vitest';

import { clearAllData } from './backup';
import { db } from './db';
import { hasSubstantiveContent } from './entry-content';
import { entriesRepo } from './repos/entries';
import { spacesRepo } from './repos/spaces';
beforeEach(async () => {
  await clearAllData();
});

describe('saveDailySession', () => {
  it('does not create a row for empty content', async () => {
    const space = await spacesRepo.create({ name: 'Life', icon: '☼', color: '#6b9fff', order: 0 });
    const date = '2027-06-15';
    const row = await entriesRepo.saveDailySession(space.id, date, {
      entryId: null,
      title: '',
      content: { type: 'doc', content: [{ type: 'paragraph' }] },
      mood: null,
      energy: null,
      tags: [],
    });
    expect(row).toBeNull();
    expect(await db.entries.count()).toBe(0);
  });

  it('creates at most one row for concurrent substantive saves', async () => {
    const space = await spacesRepo.create({ name: 'Life', icon: '☼', color: '#6b9fff', order: 0 });
    const date = '2027-06-16';
    const content = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello concurrent' }] }],
    };
    const payload = {
      entryId: null as string | null,
      title: 'Day',
      content,
      mood: null,
      energy: null,
      tags: [] as string[],
    };
    const [a, b] = await Promise.all([
      entriesRepo.saveDailySession(space.id, date, payload),
      entriesRepo.saveDailySession(space.id, date, payload),
    ]);
    expect(await db.entries.where('spaceId').equals(space.id).count()).toBe(1);
    expect(a?.id).toBe(b?.id);
    expect(hasSubstantiveContent(content, 'Day')).toBe(true);
  }, 15_000);

  it('second substantive save updates the same row', async () => {
    const space = await spacesRepo.create({ name: 'Life', icon: '☼', color: '#6b9fff', order: 0 });
    const date = '2027-06-18';
    const content = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'First' }] }],
    };
    const a = await entriesRepo.saveDailySession(space.id, date, {
      entryId: null,
      title: 'Day',
      content,
      mood: null,
      energy: null,
      tags: [],
    });
    const b = await entriesRepo.saveDailySession(space.id, date, {
      entryId: a!.id,
      title: 'Day',
      content: {
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Second' }] }],
      },
      mood: null,
      energy: null,
      tags: [],
    });
    expect(await db.entries.count()).toBe(1);
    expect(b?.plainText).toContain('Second');
  });

  it('visit-only date has no automatic row', async () => {
    const space = await spacesRepo.create({ name: 'Life', icon: '☼', color: '#6b9fff', order: 0 });
    const date = '2027-06-17';
    const existing = await entriesRepo.getDaily(space.id, date);
    expect(existing).toBeUndefined();
    await entriesRepo.saveDailySession(space.id, date, {
      entryId: null,
      title: '',
      content: null,
      mood: 3,
      energy: null,
      tags: [],
    });
    expect(await db.entries.count()).toBe(0);
  });
});