import { db, DB_VERSION, TABLE_NAMES } from './db';
import { blobToBase64, base64ToBlob } from './repos/assets';
import type { AssetBackupRow, AssetRecord } from './types';
import { BACKUP_SCHEMA_VERSION } from './types';
import { rebuildSearchIndex } from './search';

export type BackupFile = {
  backupSchemaVersion: typeof BACKUP_SCHEMA_VERSION;
  dbVersion: number;
  exportedAt: string;
  tables: Record<(typeof TABLE_NAMES)[number], unknown[]>;
};

export async function exportDatabase(): Promise<BackupFile> {
  const tables = {} as BackupFile['tables'];
  await Promise.all(
    TABLE_NAMES.map(async (name) => {
      if (name === 'assets') {
        const raw = (await db.assets.toArray()) as AssetRecord[];
        const serialized: AssetBackupRow[] = await Promise.all(
          raw.map(async (a) => ({
            id: a.id,
            mime: a.mime,
            w: a.w,
            h: a.h,
            createdAt: a.createdAt,
            dataBase64: await blobToBase64(a.blob),
          })),
        );
        tables.assets = serialized;
        return;
      }
      tables[name] = await db.table(name).toArray();
    }),
  );
  return {
    backupSchemaVersion: BACKUP_SCHEMA_VERSION,
    dbVersion: DB_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export async function downloadBackup(): Promise<void> {
  const data = await exportDatabase();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cotidie-backup-${data.exportedAt.slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importDatabase(file: BackupFile): Promise<void> {
  if (
    file.backupSchemaVersion !== BACKUP_SCHEMA_VERSION &&
    file.backupSchemaVersion !== 1
  ) {
    throw new Error(`Unsupported backup schema version ${file.backupSchemaVersion}`);
  }
  await db.transaction('rw', TABLE_NAMES, async () => {
    for (const name of TABLE_NAMES) {
      await db.table(name).clear();
      const rows = file.tables[name] ?? [];
      if (!rows.length) continue;
      if (name === 'assets') {
        const assetRows: AssetRecord[] = (rows as AssetBackupRow[]).map((r) => ({
          id: r.id,
          mime: r.mime,
          w: r.w,
          h: r.h,
          createdAt: r.createdAt,
          blob: base64ToBlob(r.dataBase64, r.mime),
        }));
        await db.assets.bulkAdd(assetRows);
        continue;
      }
      if (rows.length) await db.table(name).bulkAdd(rows as never[]);
    }
  });
  await rebuildSearchIndex();
}

export async function clearAllData(): Promise<void> {
  await db.transaction('rw', TABLE_NAMES, async () => {
    for (const name of TABLE_NAMES) {
      await db.table(name).clear();
    }
  });
  await rebuildSearchIndex();
}

export async function parseBackupJson(text: string): Promise<BackupFile> {
  const parsed = JSON.parse(text) as BackupFile;
  if (!parsed.tables || typeof parsed.dbVersion !== 'number') {
    throw new Error('Invalid backup file');
  }
  return parsed;
}