import { z } from 'zod';

import { db } from '../db';
import type { Habit } from '../types';
import { habitSchema } from '../types';
import { makeId, onFirstWrite, stamps, touch } from './helpers';

const createSchema = habitSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  archivedAt: true,
});

const updateSchema = habitSchema
  .partial()
  .omit({ id: true, createdAt: true })
  .strict();

export const habitsRepo = {
  async create(input: z.input<typeof createSchema>): Promise<Habit> {
    const data = createSchema.parse(input);
    await onFirstWrite();
    const row: Habit = {
      id: makeId(),
      archivedAt: null,
      ...stamps(),
      ...data,
      target: data.target ?? 1,
    };
    await db.habits.add(row);
    return row;
  },

  async update(id: string, patch: z.input<typeof updateSchema>): Promise<Habit> {
    const existing = await db.habits.get(id);
    if (!existing) throw new Error(`Habit not found: ${id}`);
    const parsed = updateSchema.parse(patch);
    const row: Habit = { ...existing, ...parsed, ...touch() };
    await db.habits.put(row);
    return row;
  },

  async get(id: string): Promise<Habit | undefined> {
    return db.habits.get(id);
  },

  async list(opts: { spaceId: string; includeArchived?: boolean }): Promise<Habit[]> {
    const rows = await db.habits.where('spaceId').equals(opts.spaceId).toArray();
    if (opts.includeArchived) return rows;
    return rows.filter((h) => h.archivedAt == null);
  },

  async archive(id: string): Promise<void> {
    await this.update(id, { archivedAt: new Date().toISOString() });
  },

  async hardDelete(id: string): Promise<void> {
    await db.habits.delete(id);
  },
};