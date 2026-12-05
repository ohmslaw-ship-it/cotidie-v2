import { useEffect, useState, type ReactNode } from 'react';

import { AppBackground } from '@/components/backgrounds/AppBackground';
import { subscribeThemePaletteResync } from '@/background/store';
import { initDataLayer } from '@/data/init';
import { useThemeStore } from '@/theme/store';

export function AppProviders({ children }: { children: ReactNode }) {
  const hydrate = useThemeStore((s) => s.hydrate);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    hydrate();
    const unsubTheme = subscribeThemePaletteResync();
    void initDataLayer().finally(() => setReady(true));
    return () => unsubTheme();
  }, [hydrate]);

  if (!ready) {
    return (
      <>
        <AppBackground />
        <div className="app-shell relative z-[1] grid min-h-[100dvh] place-items-center bg-transparent text-sm text-tx-3">
          Loading vault…
        </div>
      </>
    );
  }

  return (
    <>
      <AppBackground />
      <div className="app-shell relative z-[1] min-h-[100dvh] bg-transparent">{children}</div>
    </>
  );
}