import { z } from 'zod';

import { db } from '../db';
import type { Link } from '../types';
import { linkSchema } from '../types';
import { makeId, onFirstWrite, stamps } from './helpers';

const createSchema = linkSchema.omit({ id: true, createdAt: true });

export const linksRepo = {
  async create(input: z.input<typeof createSchema>): Promise<Link> {
    const data = createSchema.parse(input);
    await onFirstWrite();
    const row: Link = { id: makeId(), ...stamps(), ...data };
    await db.links.add(row);
    return row;
  },

  async get(id: string): Promise<Link | undefined> {
    return db.links.get(id);
  },

  async backlinks(type: Link['fromType'], id: string): Promise<Link[]> {
    return db.links.where('[toType+toId]').equals([type, id]).toArray();
  },

  async outlinks(type: Link['fromType'], id: string): Promise<Link[]> {
    return db.links.where('[fromType+fromId]').equals([type, id]).toArray();
  },

  async hardDelete(id: string): Promise<void> {
    await db.links.delete(id);
  },
};