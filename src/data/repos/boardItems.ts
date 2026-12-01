import { z } from 'zod';

import { db } from '../db';
import type { BoardItem } from '../types';
import { boardItemSchema } from '../types';
import { makeId, onFirstWrite, touch } from './helpers';

const createSchema = boardItemSchema.omit({ id: true, updatedAt: true });

const updateSchema = boardItemSchema.partial().omit({ id: true }).strict();

export const boardItemsRepo = {
  async create(input: z.input<typeof createSchema>): Promise<BoardItem> {
    const data = createSchema.parse(input);
    await onFirstWrite();
    const row: BoardItem = { id: makeId(), ...touch(), ...data };
    await db.boardItems.add(row);
    return row;
  },

  async update(id: string, patch: z.input<typeof updateSchema>): Promise<BoardItem> {
    const existing = await db.boardItems.get(id);
    if (!existing) throw new Error(`Board item not found: ${id}`);
    const parsed = updateSchema.parse(patch);
    const row: BoardItem = { ...existing, ...parsed, ...touch() };
    await db.boardItems.put(row);
    return row;
  },

  async list(boardId: string): Promise<BoardItem[]> {
    return db.boardItems.where('boardId').equals(boardId).toArray();
  },

  async hardDelete(id: string): Promise<void> {
    await db.boardItems.delete(id);
  },
};