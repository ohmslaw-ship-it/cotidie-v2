import { beforeEach, describe, expect, it } from 'vitest';

import { clearAllData } from '@/data/backup';
import { db } from '@/data/db';
import { todayYmd } from '@/data/ids';
import { spacesRepo } from '@/data/repos/spaces';

beforeEach(async () => {
  await clearAllData();
});

describe('daily entry policy', () => {
  it('does not auto-create a daily entry on visit (no rows until user writes)', async () => {
    const space = await spacesRepo.create({ name: 'Life', icon: '☼', color: '#6b9fff', order: 0 });
    const today = todayYmd();
    const existing = await db.entries
      .where('[spaceId+date]')
      .equals([space.id, today])
      .filter((e) => e.kind === 'daily')
      .first();
    expect(existing).toBeUndefined();
  });
});