import { useCallback, useEffect, useRef } from 'react';

export const AUTOSAVE_MS = 600;

export type SavePayload = {
  title: string;
  content: unknown;
  mood: number | null;
  energy: number | null;
  tags: string[];
};

export function useDebouncedSave(
  saveFn: (payload: SavePayload) => Promise<void>,
  debounceMs = AUTOSAVE_MS,
) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<SavePayload | null>(null);
  const saving = useRef(false);

  const flush = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const payload = pending.current;
    if (!payload || saving.current) return;
    saving.current = true;
    pending.current = null;
    try {
      await saveFn(payload);
    } finally {
      saving.current = false;
      if (pending.current) void flush();
    }
  }, [saveFn]);

  const schedule = useCallback(
    (payload: SavePayload) => {
      pending.current = payload;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        void flush();
      }, debounceMs);
    },
    [debounceMs, flush],
  );

  useEffect(() => {
    const onBlur = () => void flush();
    const onBeforeUnload = () => {
      if (pending.current) flush();
    };
    window.addEventListener('blur', onBlur);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('beforeunload', onBeforeUnload);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [flush]);

  return { schedule, flush };
}