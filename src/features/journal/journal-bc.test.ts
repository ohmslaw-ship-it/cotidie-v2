import { describe, expect, it } from 'vitest';

import { resolveBroadcastEntryUpdate } from './journal-bc';

describe('journal broadcast sync', () => {
  const self = 'tab-a';

  it('silently applies when clean', () => {
    expect(
      resolveBroadcastEntryUpdate(
        { type: 'entry-updated', entryId: 'e1', rev: 5, clientId: 'tab-b' },
        { clientId: self, dirty: false, entryId: 'e1', remoteConflict: false },
      ),
    ).toBe('apply');
  });

  it('shows conflict when dirty', () => {
    expect(
      resolveBroadcastEntryUpdate(
        { type: 'entry-updated', entryId: 'e1', rev: 5, clientId: 'tab-b' },
        { clientId: self, dirty: true, entryId: 'e1', remoteConflict: false },
      ),
    ).toBe('conflict');
  });

  it('ignores own messages', () => {
    expect(
      resolveBroadcastEntryUpdate(
        { type: 'entry-updated', entryId: 'e1', rev: 5, clientId: self },
        { clientId: self, dirty: true, entryId: 'e1', remoteConflict: false },
      ),
    ).toBe('ignore');
  });

  it('blocks saves while conflict is open', () => {
    expect(
      resolveBroadcastEntryUpdate(
        { type: 'entry-updated', entryId: 'e1', rev: 6, clientId: 'tab-b' },
        { clientId: self, dirty: true, entryId: 'e1', remoteConflict: true },
      ),
    ).toBe('ignore');
  });
});