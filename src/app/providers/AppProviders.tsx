import { useEffect, useState, type ReactNode } from 'react';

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
      <div className="grid h-screen place-items-center text-sm text-tx-3">Loading vault…</div>
    );
  }

  return children;
}