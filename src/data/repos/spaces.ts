import { z } from 'zod';

import { db } from '../db';
import type { Space } from '../types';
import { spaceCreateSchema, spaceSchema } from '../types';
import { makeId, onFirstWrite, stamps, touch } from './helpers';

const updateSchema = spaceSchema
  .partial()
  .omit({ id: true, createdAt: true })
  .strict();

export const spacesRepo = {
  async create(input: z.input<typeof spaceCreateSchema>): Promise<Space> {
    const data = spaceCreateSchema.parse(input);
    await onFirstWrite();
    const row: Space = {
      id: makeId(),
      archivedAt: null,
      ...stamps(),
      ...data,
    };
    await db.spaces.add(row);
    return row;
  },

  async update(id: string, patch: z.input<typeof updateSchema>): Promise<Space> {
    const existing = await db.spaces.get(id);
    if (!existing) throw new Error(`Space not found: ${id}`);
    const parsed = updateSchema.parse(patch);
    const row: Space = { ...existing, ...parsed, ...touch() };
    await db.spaces.put(row);
    return row;
  },

  async get(id: string): Promise<Space | undefined> {
    return db.spaces.get(id);
  },

  async list(opts?: { includeArchived?: boolean }): Promise<Space[]> {
    const rows = await db.spaces.orderBy('order').toArray();
    if (opts?.includeArchived) return rows;
    return rows.filter((s) => s.archivedAt == null);
  },

  async archive(id: string): Promise<void> {
    await this.update(id, { archivedAt: new Date().toISOString() });
  },

  async restoreArchive(id: string): Promise<void> {
    await this.update(id, { archivedAt: null });
  },

  async hardDelete(id: string): Promise<void> {
    await db.spaces.delete(id);
  },
};