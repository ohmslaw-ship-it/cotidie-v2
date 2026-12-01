import { renderHook, act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useDebouncedSave, AUTOSAVE_MS } from './useJournalAutosave';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useJournalAutosave', () => {
  it('debounces save calls', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useDebouncedSave(save, AUTOSAVE_MS));
    act(() => {
      result.current.schedule({ title: 'A', content: null, mood: null, energy: null, tags: [] });
      result.current.schedule({ title: 'B', content: null, mood: null, energy: null, tags: [] });
    });
    expect(save).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(AUTOSAVE_MS + 10);
    });
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0]![0].title).toBe('B');
    await act(async () => {
      await result.current.flush();
    });
  });
});