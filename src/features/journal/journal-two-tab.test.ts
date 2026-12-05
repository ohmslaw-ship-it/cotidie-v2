import { describe, expect, it } from 'vitest';

import { resolveBroadcastEntryUpdate } from './journal-bc';
import { shouldAutoApplyRemote, shouldOfferConflictUi } from './journal-remote-sync';

describe('two-tab entry sync', () => {
  const tab1 = 'client-tab-1';
  const tab2 = 'client-tab-2';

  it('tab1 applies tab2 silently when clean', () => {
    const msg = { type: 'entry-updated' as const, entryId: 'e1', rev: 4, clientId: tab2 };
    expect(
      resolveBroadcastEntryUpdate(msg, {
        clientId: tab1,
        dirty: false,
        entryId: 'e1',
        sessionKey: null,
        remoteConflict: false,
      }),
    ).toBe(
      'apply',
    );
    expect(shouldAutoApplyRemote({ clientId: tab2, rev: 4 }, { clientId: tab1, lastSavedRev: 3, dirty: false, editorFocused: false })).toBe(
      true,
    );
  });

  it('tab1 blocks overwrite when dirty and shows conflict', () => {
    const msg = { type: 'entry-updated' as const, entryId: 'e1', rev: 4, clientId: tab2 };
    expect(
      resolveBroadcastEntryUpdate(msg, {
        clientId: tab1,
        dirty: true,
        entryId: 'e1',
        sessionKey: null,
        remoteConflict: false,
      }),
    ).toBe(
      'conflict',
    );
    expect(shouldOfferConflictUi({ clientId: tab2, rev: 4 }, { clientId: tab1, lastSavedRev: 3, dirty: true, editorFocused: false })).toBe(
      true,
    );
  });
});