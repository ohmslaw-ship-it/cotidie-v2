import { db, DB_VERSION, TABLE_NAMES } from './db';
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
  if (file.backupSchemaVersion !== BACKUP_SCHEMA_VERSION) {
    throw new Error(`Unsupported backup schema version ${file.backupSchemaVersion}`);
  }
  await db.transaction('rw', TABLE_NAMES, async () => {
    for (const name of TABLE_NAMES) {
      await db.table(name).clear();
      const rows = file.tables[name] ?? [];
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