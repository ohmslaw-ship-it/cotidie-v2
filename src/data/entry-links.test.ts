import { beforeEach, describe, expect, it } from 'vitest';

import { clearAllData } from './backup';
import { db } from './db';
import { syncEntryLinks } from './entry-links';
import { newId, nowIso, todayYmd } from './ids';
import { richJournalDoc } from './tiptap-doc';

beforeEach(async () => {
  await clearAllData();
});

describe('syncEntryLinks', () => {
  it('adds and removes links when wikilinks change', async () => {
    const spaceId = newId();
    await db.spaces.add({
      id: spaceId,
      name: 'Life',
      icon: '☼',
      color: '#000',
      order: 0,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      archivedAt: null,
    });
    const noteId = newId();
    await db.notes.add({
      id: noteId,
      spaceId,
      title: 'Razorpay APM',
      content: null,
      plainText: '',
      tags: [],
      pinned: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      deletedAt: null,
    });
    const entryId = newId();
    const content = richJournalDoc('Day', [
      { paragraphs: ['Working on [[Razorpay APM]] today.'] },
    ]);
    await db.entries.add({
      id: entryId,
      spaceId,
      date: todayYmd(),
      kind: 'daily',
      title: 'Day',
      content,
      plainText: 'x',
      mood: null,
      energy: null,
      tags: [],
      clientId: '',
      rev: 0,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      deletedAt: null,
    });

    const first = await syncEntryLinks(entryId, spaceId, content);
    expect(first.added).toHaveLength(1);
    expect(await db.links.count()).toBe(1);

    const stripped = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'No links' }] }] };
    const second = await syncEntryLinks(entryId, spaceId, stripped);
    expect(second.removed).toHaveLength(1);
    expect(await db.links.count()).toBe(0);
  });
});