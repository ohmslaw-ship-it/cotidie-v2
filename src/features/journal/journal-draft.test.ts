import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  clearDraft,
  isDraftNewerThanEntry,
  readDraft,
  writeDraft,
} from './journal-draft';

const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    length: 0,
    key: () => null,
  });
});

describe('journal draft storage', () => {
  it('round-trips payload', () => {
    writeDraft('s1:daily:2027-01-01', {
      title: 't',
      content: { type: 'doc', content: [] },
      mood: null,
      energy: null,
      tags: [],
    });
    const d = readDraft('s1:daily:2027-01-01');
    expect(d?.payload.title).toBe('t');
    clearDraft('s1:daily:2027-01-01');
    expect(readDraft('s1:daily:2027-01-01')).toBeNull();
  });

  it('detects draft newer than entry', () => {
    const draft = { updatedAt: '2027-01-02T00:00:00.000Z', payload: {} as never };
    expect(isDraftNewerThanEntry(draft, '2027-01-01T12:00:00.000Z')).toBe(true);
    expect(isDraftNewerThanEntry(draft, '2027-01-03T00:00:00.000Z')).toBe(false);
  });
});