import { z } from 'zod';

import { db } from '../db';
import type { Tag } from '../types';
import { tagSchema } from '../types';
import { makeId, onFirstWrite, stamps } from './helpers';

const createSchema = tagSchema.omit({ id: true, createdAt: true });

export const tagsRepo = {
  async create(input: z.input<typeof createSchema>): Promise<Tag> {
    const data = createSchema.parse(input);
    const name = data.name.trim().toLowerCase();
    await onFirstWrite();
    const existing = await db.tags.where('name').equals(name).first();
    if (existing) return existing;
    const row: Tag = { id: makeId(), ...data, name, ...stamps() };
    await db.tags.add(row);
    return row;
  },

  async get(id: string): Promise<Tag | undefined> {
    return db.tags.get(id);
  },

  async getByName(name: string): Promise<Tag | undefined> {
    return db.tags.where('name').equals(name.trim().toLowerCase()).first();
  },

  async ensure(name: string): Promise<Tag> {
  const row = await this.getByName(name);
  if (row) return row;
  return this.create({ name: name.trim().toLowerCase(), color: '#8a8790' });
  },

  async list(): Promise<Tag[]> {
    return db.tags.orderBy('name').toArray();
  },

  async hardDelete(id: string): Promise<void> {
    await db.tags.delete(id);
  },
};