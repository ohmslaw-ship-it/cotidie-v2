import { settingsRepo } from './repos/settings';

export const ACTIVE_SPACE_KEY = 'activeSpaceId';

export async function persistActiveSpace(spaceId: string): Promise<void> {
  await settingsRepo.set(ACTIVE_SPACE_KEY, spaceId);
}

export async function readActiveSpaceId(): Promise<string | undefined> {
  return settingsRepo.get<string>(ACTIVE_SPACE_KEY);
}