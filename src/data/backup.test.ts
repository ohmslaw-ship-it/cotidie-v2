import { beforeEach, describe, expect, it } from 'vitest';

import { clearAllData, exportDatabase, importDatabase } from './backup';
import { db } from './db';
import { spacesRepo } from './repos/spaces';

beforeEach(async () => {
  await clearAllData();
});

describe('backup', () => {
  it('export → clear → import round trip', async () => {
    await spacesRepo.create({ name: 'Life', icon: '☼', color: '#6b9fff', order: 0 });
    await spacesRepo.create({ name: 'Work', icon: '◆', color: '#f4a261', order: 1 });
    const backup = await exportDatabase();
    expect(backup.dbVersion).toBeGreaterThan(0);
    expect(backup.tables.spaces).toHaveLength(2);

    await clearAllData();
    expect(await db.spaces.count()).toBe(0);

    await importDatabase(backup);
    expect(await db.spaces.count()).toBe(2);
  });

  it('accepts schema v1 backups', async () => {
    await spacesRepo.create({ name: 'Legacy', icon: '☼', color: '#6b9fff', order: 0 });
    const backup = await exportDatabase();
    const v1 = { ...backup, backupSchemaVersion: 1 } as unknown as typeof backup;
    await clearAllData();
    await importDatabase(v1);
    expect(await db.spaces.count()).toBe(1);
  });
});