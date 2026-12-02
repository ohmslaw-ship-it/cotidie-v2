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

  it('does not auto-apply with unsaved edits', () => {
    const dirty = { ...local, dirty: true, editorFocused: false };
    expect(shouldAutoApplyRemote({ clientId: 'tab-b', rev: 5 }, dirty)).toBe(false);
    expect(shouldOfferConflictUi({ clientId: 'tab-b', rev: 5 }, dirty)).toBe(true);
  });

  it('auto-applies remote when clean', () => {
    expect(shouldAutoApplyRemote({ clientId: 'tab-b', rev: 5 }, local)).toBe(true);
  });
});