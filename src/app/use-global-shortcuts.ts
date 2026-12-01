import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { useUiStore } from './ui-store';

export function useGlobalShortcuts(): void {
  const navigate = useNavigate();
  const setCommandOpen = useUiStore((s) => s.setCommandOpen);
  const nextSpace = useUiStore((s) => s.nextSpace);
  const prevSpace = useUiStore((s) => s.prevSpace);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(true);
        return;
      }
      if (e.key === ']') {
        e.preventDefault();
        nextSpace();
        return;
      }
      if (e.key === '[') {
        e.preventDefault();
        prevSpace();
      }
      if (meta && ['1', '2', '3'].includes(e.key)) {
        e.preventDefault();
        const idx = Number(e.key) - 1;
        useUiStore.getState().setSpace(idx);
        void navigate('/today');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, nextSpace, prevSpace, setCommandOpen]);
}