export type BcEntryMessage = {
  type: 'entry-updated';
  entryId: string;
  rev: number;
  clientId: string;
  sessionKey?: string;
};

export type BcLocalState = {
  clientId: string;
  dirty: boolean;
  entryId: string | null;
  sessionKey: string | null;
  remoteConflict: boolean;
};

export type BcAction = 'ignore' | 'apply' | 'conflict';

function entryMatches(msg: BcEntryMessage, local: BcLocalState): boolean {
  if (msg.sessionKey && local.sessionKey) return msg.sessionKey === local.sessionKey;
  if (local.entryId) return msg.entryId === local.entryId;
  return false;
}

export function resolveBroadcastEntryUpdate(msg: BcEntryMessage, local: BcLocalState): BcAction {
  if (msg.clientId === local.clientId) return 'ignore';
  if (!entryMatches(msg, local)) return 'ignore';
  if (local.remoteConflict) return 'ignore';
  if (local.dirty) return 'conflict';
  return 'apply';
}