import { describe, expect, it } from 'vitest';

import {
  shouldAutoApplyRemote,
  shouldIgnoreLiveQueryUpdate,
  shouldOfferConflictUi,
} from './journal-remote-sync';

const local = {
  clientId: 'tab-a',
  lastSavedRev: 3,
  dirty: false,
  editorFocused: false,
};

describe('journal remote sync', () => {
  it('ignores own clientId writes', () => {
    expect(shouldIgnoreLiveQueryUpdate({ clientId: 'tab-a', rev: 4 }, local)).toBe(true);
  });

  it('ignores stale rev from own tab race', () => {
    expect(shouldIgnoreLiveQueryUpdate({ clientId: 'tab-b', rev: 2 }, local)).toBe(true);
  });

  it('does not auto-apply while focused with unsaved edits', () => {
    const focused = { ...local, dirty: true, editorFocused: true };
    expect(shouldAutoApplyRemote({ clientId: 'tab-b', rev: 5 }, focused)).toBe(false);
    expect(shouldOfferConflictUi({ clientId: 'tab-b', rev: 5 }, focused)).toBe(true);
  });

  it('auto-applies remote when clean', () => {
    expect(shouldAutoApplyRemote({ clientId: 'tab-b', rev: 5 }, local)).toBe(true);
  });
});