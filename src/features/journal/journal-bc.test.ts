import { describe, expect, it } from 'vitest';

import { resolveBroadcastEntryUpdate } from './journal-bc';

describe('journal broadcast sync', () => {
  const self = 'tab-a';

  it('silently applies when clean', () => {
    expect(
      resolveBroadcastEntryUpdate(
        { type: 'entry-updated', entryId: 'e1', rev: 5, clientId: 'tab-b' },
        { clientId: self, dirty: false, entryId: 'e1', sessionKey: null, remoteConflict: false },
      ),
    ).toBe('apply');
  });

  it('shows conflict when dirty', () => {
    expect(
      resolveBroadcastEntryUpdate(
        { type: 'entry-updated', entryId: 'e1', rev: 5, clientId: 'tab-b' },
        { clientId: self, dirty: true, entryId: 'e1', sessionKey: null, remoteConflict: false },
      ),
    ).toBe('conflict');
  });

  it('ignores own messages', () => {
    expect(
      resolveBroadcastEntryUpdate(
        { type: 'entry-updated', entryId: 'e1', rev: 5, clientId: self },
        { clientId: self, dirty: true, entryId: 'e1', sessionKey: null, remoteConflict: false },
      ),
    ).toBe('ignore');
  });

  it('matches by sessionKey when entryId not set yet', () => {
    expect(
      resolveBroadcastEntryUpdate(
        {
          type: 'entry-updated',
          entryId: 'e-new',
          rev: 2,
          clientId: 'tab-b',
          sessionKey: 'sp1:daily:2025-01-01',
        },
        {
          clientId: self,
          dirty: true,
          entryId: null,
          sessionKey: 'sp1:daily:2025-01-01',
          remoteConflict: false,
        },
      ),
    ).toBe('conflict');
  });

  it('blocks saves while conflict is open', () => {
    expect(
      resolveBroadcastEntryUpdate(
        { type: 'entry-updated', entryId: 'e1', rev: 6, clientId: 'tab-b' },
        { clientId: self, dirty: true, entryId: 'e1', sessionKey: null, remoteConflict: true },
      ),
    ).toBe('ignore');
  });
});