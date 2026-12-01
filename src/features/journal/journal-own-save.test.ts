import { beforeEach, describe, expect, it } from 'vitest';

import { shouldIgnoreLiveQueryUpdate, shouldOfferConflictUi } from './journal-remote-sync';

describe('own saves vs remote', () => {
  const tab = 'client-a';

  beforeEach(() => {
    // no-op
  });

  it('does not treat own clientId writes as remote conflict', () => {
    const local = { clientId: tab, lastSavedRev: 2, dirty: true, editorFocused: true };
    expect(shouldIgnoreLiveQueryUpdate({ clientId: tab, rev: 3 }, local)).toBe(true);
    expect(shouldOfferConflictUi({ clientId: tab, rev: 3 }, local)).toBe(false);
  });

  it('offers conflict UI for another tab while typing', () => {
    const local = { clientId: tab, lastSavedRev: 2, dirty: true, editorFocused: true };
    expect(shouldOfferConflictUi({ clientId: 'client-b', rev: 4 }, local)).toBe(true);
  });
});