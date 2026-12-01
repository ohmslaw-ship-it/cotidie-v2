import { db } from '../db';
import { onFirstWrite } from './helpers';

export const settingsRepo = {
  async get<T = unknown>(key: string): Promise<T | undefined> {
    const row = await db.settings.get(key);
    return row?.value as T | undefined;
  },

  async set(key: string, value: unknown): Promise<void> {
    await onFirstWrite();
    await db.settings.put({ key, value });
  },

  async remove(key: string): Promise<void> {
    await db.settings.delete(key);
  },
};