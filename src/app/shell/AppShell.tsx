import { Outlet } from 'react-router-dom';

import { AppBackground } from '@/components/backgrounds/AppBackground';
import { CommandPalette } from '@/app/CommandPalette';
import { useGlobalShortcuts } from '@/app/use-global-shortcuts';
import { Toast } from '@/components/ui';
import { useUiStore } from '@/app/ui-store';
import { cn } from '@/lib/cn';

import { MobileBottomBar } from './MobileBottomBar';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppShell() {
  useGlobalShortcuts();
  const toast = useUiStore((s) => s.toast);
  const clearToast = useUiStore((s) => s.clearToast);
  const drawerOpen = useUiStore((s) => s.mobileDrawerOpen);
  const setDrawerOpen = useUiStore((s) => s.setMobileDrawerOpen);

  return (
    <>
      <AppBackground />
      <div className="page-gutter grid h-screen gap-4 py-4 max-md:block max-md:h-auto max-md:pt-0 max-md:pb-24 md:grid-cols-[17.5rem_minmax(0,1fr)] min-[1900px]:md:grid-cols-[19rem_minmax(0,1fr)]">
        <Sidebar className="hidden md:flex" />
        <div className="flex min-h-0 min-w-0 flex-col items-stretch justify-start">
          <TopBar />
          <main className="min-h-0 flex-1 overflow-hidden">
            <Outlet />
          </main>
        </div>
      </div>

      <div
        className={cn(
          'fixed inset-0 z-40 md:hidden',
          drawerOpen ? 'pointer-events-auto' : 'pointer-events-none',
        )}
        aria-hidden={!drawerOpen}
      >
        <button
          type="button"
          className={cn(
            'absolute inset-0 bg-bg/65 backdrop-blur-sm transition-opacity',
            drawerOpen ? 'opacity-100' : 'opacity-0',
          )}
          aria-label="Close menu"
          onClick={() => setDrawerOpen(false)}
        />
        <div
          className={cn(
            'absolute top-0 left-0 h-full w-[min(17.5rem,88vw)] p-2.5 pl-2.5 transition-transform duration-300',
            drawerOpen ? 'translate-x-0' : '-translate-x-full',
            'motion-reduced:transition-none motion-off:transition-none',
          )}
        >
          <Sidebar
            forceExpanded
            className="flex h-full rounded-shell"
            onNavigate={() => setDrawerOpen(false)}
          />
        </div>
      </div>

      <CommandPalette />
      <Toast message={toast} onDismiss={clearToast} />
      <MobileBottomBar />
    </>
  );
}