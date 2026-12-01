import { beforeEach, describe, expect, it } from 'vitest';

import { clearAllData } from './backup';
import { db } from './db';
import { snapshotsRepo, SNAPSHOT_RETENTION } from './repos/snapshots';
import { newId } from './ids';

beforeEach(async () => {
  await clearAllData();
});

describe('snapshots', () => {
  it('retains at most 20 snapshots', async () => {
    const entryId = newId();
    for (let i = 0; i < SNAPSHOT_RETENTION + 5; i++) {
      await db.entrySnapshots.add({
        id: newId(),
        entryId,
        title: `t${i}`,
        content: { type: 'doc', content: [] },
        createdAt: new Date(2024, 0, i).toISOString(),
      });
    }
    await snapshotsRepo.prune(entryId);
    const all = await snapshotsRepo.list(entryId);
    expect(all).toHaveLength(SNAPSHOT_RETENTION);
  });
});