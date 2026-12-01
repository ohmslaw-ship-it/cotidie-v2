export type LocalEditClock = {
  clientId: string;
  lastSavedRev: number;
  dirty: boolean;
  editorFocused: boolean;
};

export type RemoteEntryClock = {
  clientId?: string | null;
  rev?: number | null;
};

export function isOwnWrite(remote: RemoteEntryClock, local: LocalEditClock): boolean {
  return (remote.clientId ?? '') === local.clientId;
}

export function shouldIgnoreLiveQueryUpdate(remote: RemoteEntryClock, local: LocalEditClock): boolean {
  if (isOwnWrite(remote, local)) return true;
  const rev = remote.rev ?? 0;
  if (rev <= local.lastSavedRev) return true;
  return false;
}

export function shouldOfferConflictUi(remote: RemoteEntryClock, local: LocalEditClock): boolean {
  if (isOwnWrite(remote, local)) return false;
  const rev = remote.rev ?? 0;
  if (rev <= local.lastSavedRev) return false;
  if (local.dirty && local.editorFocused) return true;
  return rev > local.lastSavedRev;
}

export function shouldAutoApplyRemote(remote: RemoteEntryClock, local: LocalEditClock): boolean {
  if (shouldIgnoreLiveQueryUpdate(remote, local)) return false;
  if (local.dirty && local.editorFocused) return false;
  return (remote.rev ?? 0) > local.lastSavedRev;
}