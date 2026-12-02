import { describe, expect, it } from 'vitest';

import { presentationForSession } from './journal-presentation';

describe('presentationForSession', () => {
  it('returns empty state when route key does not match loaded session', () => {
    const state = {
      entryId: 'e1',
      title: 'Stale',
      content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'x' }] }] },
      mood: null,
      energy: null,
      tags: [],
      loadedAt: null,
    };
    const out = presentationForSession('s1:daily:2027-03-11', 's1:daily:2027-03-10', state);
    expect(out.title).toBe('');
    expect(out.entryId).toBeNull();
  });

  it('returns state when keys match', () => {
    const state = {
      entryId: 'e1',
      title: 'Ok',
      content: null,
      mood: null,
      energy: null,
      tags: [],
      loadedAt: null,
    };
    const key = 's1:daily:2027-03-10';
    expect(presentationForSession(key, key, state).title).toBe('Ok');
  });
});