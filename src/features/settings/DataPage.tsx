import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { Button, Dialog } from '@/components/ui';
import { useUiStore } from '@/app/ui-store';
import { clearAllData, downloadBackup, importDatabase, parseBackupJson } from '@/data/backup';
import { ensureDefaultSpace, initDataLayer } from '@/data/init';
import { generateSampleData } from '@/data/seed';
import { getTableCounts, type TableCounts } from '@/data/stats';
import {
  estimateStorageUsage,
  isStoragePersisted,
  requestStoragePersist,
} from '@/data/storage-persist';

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function DataPage() {
  const showToast = useUiStore((s) => s.showToast);
  const [counts, setCounts] = useState<TableCounts | null>(null);
  const [storage, setStorage] = useState<{ usage: number; quota: number } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const refresh = useCallback(async () => {
    setCounts(await getTableCounts());
    setStorage(await estimateStorageUsage());
    setPersisted(await isStoragePersisted());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const runSample = async (stress: boolean) => {
    setBusy(true);
    try {
      await generateSampleData({ days: stress ? 90 : 90, stress });
      await initDataLayer();
      await requestStoragePersist();
      showToast(stress ? 'Stress data loaded' : 'Sample data loaded');
      await refresh();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Load failed');
    } finally {
      setBusy(false);
    }
  };

  const runClear = async () => {
    setBusy(true);
    setConfirmClear(false);
    try {
      await clearAllData();
      await ensureDefaultSpace();
      await initDataLayer();
      showToast('All data cleared');
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const onImportFile = async (file: File) => {
    setBusy(true);
    try {
      const text = await file.text();
      const backup = await parseBackupJson(text);
      await importDatabase(backup);
      await initDataLayer();
      showToast('Backup imported');
      await refresh();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Import failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8 p-6">
      <header>
        <Link to="/settings/appearance" className="text-sm text-tx-3 hover:text-tx">
          ← Appearance
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Data</h1>
        <p className="mt-1 text-sm text-tx-3">
          Local-first vault on this device (IndexedDB). Export before risky changes.
        </p>
      </header>

      <section className="space-y-3 rounded-[0.9rem] border border-line bg-s2 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-tx-3">Sample data</h2>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => void runSample(false)}>
            Load sample data
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => void runSample(true)}>
            Load stress data
          </Button>
        </div>
        <p className="text-xs text-tx-3">
          Sample: 3 spaces, ~90 days of journal, tasks, habits. Stress: 10k entries + 5k notes +
          5k tasks (batched).
        </p>
      </section>

      <section className="space-y-3 rounded-[0.9rem] border border-line bg-s2 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-tx-3">Backup</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={busy} onClick={() => void downloadBackup()}>
            Export JSON
          </Button>
          <label className="inline-flex cursor-pointer items-center">
            <span className="rounded-md border border-line bg-s3 px-3 py-2 text-sm text-tx hover:bg-s2">
              Import JSON
            </span>
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onImportFile(f);
                e.target.value = '';
              }}
            />
          </label>
          <Button variant="secondary" disabled={busy} onClick={() => setConfirmClear(true)}>
            Clear all data
          </Button>
        </div>
      </section>

      <section className="space-y-2 rounded-[0.9rem] border border-line bg-s2 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-tx-3">Stats</h2>
        {counts ? (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-xs text-tx-2 md:grid-cols-3">
            {Object.entries(counts).map(([table, n]) => (
              <li key={table}>
                {table}: {n}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-tx-3">Loading…</p>
        )}
        <p className="text-sm text-tx-2">
          Storage:{' '}
          {storage
            ? `${formatBytes(storage.usage)} / ${formatBytes(storage.quota)} estimated`
            : '—'}
        </p>
        <p className="text-sm text-tx-2">
          Persistent storage:{' '}
          {persisted === null ? '…' : persisted ? 'granted' : 'not persistent (may be evicted)'}
        </p>
      </section>

      <Dialog open={confirmClear} onClose={() => setConfirmClear(false)} title="Clear all data?">
        <p className="px-5 pb-4 text-sm text-tx-2">
          This removes every space, entry, note, and task from this browser. Export first if you
          might need a copy.
        </p>
        <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
          <Button variant="secondary" onClick={() => setConfirmClear(false)}>
            Cancel
          </Button>
          <Button disabled={busy} onClick={() => void runClear()}>
            Clear everything
          </Button>
        </div>
      </Dialog>
    </div>
  );
}