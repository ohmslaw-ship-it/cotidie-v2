import { stateFromEntry, type JournalEditorState } from '@/features/journal/journal-session';

/** Editor chrome only reflects loaded session; blank while route ≠ loaded session. */
export function presentationForSession(
  routeSessionKey: string,
  loadedSessionKey: string | null,
  state: JournalEditorState,
): JournalEditorState {
  if (!loadedSessionKey || loadedSessionKey !== routeSessionKey) {
    return stateFromEntry(null);
  }
  return state;
}