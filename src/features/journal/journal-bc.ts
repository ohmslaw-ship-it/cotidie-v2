export type BcEntryMessage = {
  type: 'entry-updated';
  entryId: string;
  rev: number;
  clientId: string;
};

export type BcLocalState = {
  clientId: string;
  dirty: boolean;
  entryId: string | null;
  remoteConflict: boolean;
};

export type BcAction = 'ignore' | 'apply' | 'conflict';

export function resolveBroadcastEntryUpdate(msg: BcEntryMessage, local: BcLocalState): BcAction {
  if (msg.clientId === local.clientId) return 'ignore';
  if (local.entryId && msg.entryId !== local.entryId) return 'ignore';
  if (local.remoteConflict) return 'ignore';
  if (local.dirty) return 'conflict';
  return 'apply';
}