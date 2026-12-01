import { beforeEach, describe, expect, it } from 'vitest';

import { clearAllData, exportDatabase } from './backup';
import { assetsRepo, base64ToBlob } from './repos/assets';
import type { AssetBackupRow } from './types';

beforeEach(async () => {
  await clearAllData();
});

describe('asset backup', () => {
  it('decodes base64 payloads into blobs', () => {
    const dataBase64 = btoa('hello');
    const restored = base64ToBlob(dataBase64, 'text/plain');
    expect(restored.size).toBe(5);
    expect(restored.type).toBe('text/plain');
    expect(atob(dataBase64)).toBe('hello');
  });

  it('includes serialized assets in export', async () => {
    const blob = new Blob(['hello'], { type: 'text/plain' });
    await assetsRepo.createFromBlob(blob);
    const backup = await exportDatabase();
    const rows = backup.tables.assets as AssetBackupRow[];
    expect(rows).toHaveLength(1);
    expect(rows[0]!.dataBase64).toBeTruthy();
    expect(rows[0]!.mime).toBe('text/plain');
  });
});