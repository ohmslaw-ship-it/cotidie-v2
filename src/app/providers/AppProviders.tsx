import { useEffect, type ReactNode } from 'react';

import { useThemeStore } from '@/theme/store';

export function AppProviders({ children }: { children: ReactNode }) {
  const hydrate = useThemeStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return children;
}