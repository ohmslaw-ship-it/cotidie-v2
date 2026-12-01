import { Outlet } from 'react-router-dom';

import { CommandPalette } from '@/app/CommandPalette';
import { useGlobalShortcuts } from '@/app/use-global-shortcuts';
import { Toast } from '@/components/ui';
import { useUiStore } from '@/app/ui-store';

import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppShell() {
  useGlobalShortcuts();
  const toast = useUiStore((s) => s.toast);
  const clearToast = useUiStore((s) => s.clearToast);

  return (
    <div className="grid h-screen gap-2.5 p-2.5 max-md:block max-md:h-auto max-md:pb-24 md:grid-cols-[17.5rem_minmax(0,1fr)] min-[1900px]:md:grid-cols-[19rem_minmax(0,1fr)]">
      <Sidebar />
      <div className="grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)]">
        <TopBar />
        <main className="min-h-0 overflow-hidden">
          <Outlet />
        </main>
      </div>
      <CommandPalette />
      <Toast message={toast} onDismiss={clearToast} />
    </div>
  );
}