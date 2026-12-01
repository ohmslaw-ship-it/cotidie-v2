import { describe, expect, it } from 'vitest';

import { buildSessionKey, stateFromEntry } from './journal-session';

describe('journal session', () => {
  it('builds distinct keys per date and space', () => {
    const a = buildSessionKey('s1', { date: '2027-01-01' });
    const b = buildSessionKey('s1', { date: '2027-01-02' });
    const c = buildSessionKey('s2', { date: '2027-01-01' });
    expect(a).not.toBe(b);
    expect(a).not.toBe(c);
  });

  it('empty entry state is blank', () => {
    const st = stateFromEntry(null);
    expect(st.entryId).toBeNull();
    expect(st.title).toBe('');
  });
});