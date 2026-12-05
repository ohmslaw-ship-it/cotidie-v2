import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { useBackgroundStore } from '@/background/store';
import { db } from '@/data/db';
import { isEditableTarget, isProseMirrorRoot } from '@/lib/editing-target';

import { useUiStore } from './ui-store';

export function useGlobalShortcuts(): void {
  const navigate = useNavigate();
  const setCommandOpen = useUiStore((s) => s.setCommandOpen);
  const nextSpace = useUiStore((s) => s.nextSpace);
  const prevSpace = useUiStore((s) => s.prevSpace);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      const alt = e.altKey;
      const typing = !meta && !alt && (isEditableTarget(e.target) || isProseMirrorRoot(e.target));
      if (typing) return;
      if (meta && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(true);
        return;
      }
      if (meta && e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        useBackgroundStore.getState().toggleStillMotion();
        return;
      }
      if (e.key === ']') {
        e.preventDefault();
        void db.spaces
          .orderBy('order')
          .toArray()
          .then((spaces) => {
            const ids = spaces.filter((s) => !s.archivedAt).map((s) => s.id);
            nextSpace(ids);
          });
        return;
      }
      if (e.key === '[') {
        e.preventDefault();
        void db.spaces
          .orderBy('order')
          .toArray()
          .then((spaces) => {
            const ids = spaces.filter((s) => !s.archivedAt).map((s) => s.id);
            prevSpace(ids);
          });
        return;
      }
      if ((e.ctrlKey || meta) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        void navigate('/journal');
        return;
      }
      if (meta && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        void navigate('/today');
        return;
      }
      if (meta && ['1', '2', '3'].includes(e.key)) {
        e.preventDefault();
        const idx = Number(e.key) - 1;
        void db.spaces
          .orderBy('order')
          .toArray()
          .then((spaces) => {
            const ids = spaces.filter((s) => !s.archivedAt).map((s) => s.id);
            if (ids[idx]) {
              useUiStore.getState().setSpace(idx, ids);
              void navigate('/today');
            }
          });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, nextSpace, prevSpace, setCommandOpen]);
}