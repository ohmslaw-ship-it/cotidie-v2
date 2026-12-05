import { useBackgroundStore } from '@/background/store';
import { useUiStore } from '@/app/ui-store';

import { readActiveSpaceId } from './active-space';
import { settingsRepo } from './repos/settings';
import { spacesRepo } from './repos/spaces';
import { rebuildSearchIndex } from './search';
import { requestStoragePersist } from './storage-persist';

const ACTIVE_SPACE_KEY = 'activeSpaceId';

export async function ensureDefaultSpace(): Promise<string> {
  const spaces = await spacesRepo.list();
  if (spaces.length > 0) return spaces[0]!.id;

  const life = await spacesRepo.create({
    name: 'Life',
    icon: 'Sun',
    color: '#6b9fff',
    order: 0,
  });
  return life.id;
}

export async function initDataLayer(): Promise<void> {
  await ensureDefaultSpace();
  const spaces = await spacesRepo.list();
  let activeId = await readActiveSpaceId();
  if (!activeId || !spaces.some((s) => s.id === activeId)) {
    activeId = spaces[0]?.id;
    if (activeId) await settingsRepo.set(ACTIVE_SPACE_KEY, activeId);
  }
  if (activeId) {
    const idx = spaces.findIndex((s) => s.id === activeId);
    useUiStore.getState().setSpaceById(activeId, idx >= 0 ? idx : 0);
  }
  await rebuildSearchIndex();
  await requestStoragePersist();
  await useBackgroundStore.getState().hydrate();
}