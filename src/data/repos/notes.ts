import { z } from 'zod';

import { db } from '../db';
import { docPlainText } from '../plain-text';
import type { Note } from '../types';
import { noteSchema } from '../types';
import { indexSearchDoc, removeSearchDoc } from '../search';
import { activeOnly, makeId, onFirstWrite, stamps, touch } from './helpers';

const createSchema = noteSchema.omit({
  id: true,
  plainText: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
});

const updateSchema = noteSchema
  .partial()
  .omit({ id: true, createdAt: true, plainText: true })
  .strict();

export const notesRepo = {
  async create(input: z.input<typeof createSchema>): Promise<Note> {
    const data = createSchema.parse(input);
    await onFirstWrite();
    const plainText = docPlainText(data.content, data.title);
    const row: Note = {
      id: makeId(),
      plainText,
      deletedAt: null,
      ...stamps(),
      ...data,
    };
    await db.notes.add(row);
    void indexSearchDoc({
      id: row.id,
      type: 'note',
      spaceId: row.spaceId,
      title: row.title,
      plainText: row.plainText,
      tags: row.tags,
    });
    return row;
  },

  async update(id: string, patch: z.input<typeof updateSchema>): Promise<Note> {
    const existing = await db.notes.get(id);
    if (!existing) throw new Error(`Note not found: ${id}`);
    const parsed = updateSchema.parse(patch);
    const content = parsed.content !== undefined ? parsed.content : existing.content;
    const title = parsed.title ?? existing.title;
    const plainText =
      parsed.content !== undefined || parsed.title !== undefined
        ? docPlainText(content, title)
        : existing.plainText;
    const row: Note = {
      ...existing,
      ...parsed,
      content: content as Note['content'],
      plainText,
      ...touch(),
    };
    await db.notes.put(row);
    if (row.deletedAt == null) {
      void indexSearchDoc({
        id: row.id,
        type: 'note',
        spaceId: row.spaceId,
        title: row.title,
        plainText: row.plainText,
        tags: row.tags,
      });
    } else {
      void removeSearchDoc(row.id);
    }
    return row;
  },

  async get(id: string): Promise<Note | undefined> {
    return db.notes.get(id);
  },

  async list(opts: { spaceId: string; includeDeleted?: boolean }): Promise<Note[]> {
    const rows = await db.notes
      .where('[spaceId+updatedAt]')
      .between([opts.spaceId, ''], [opts.spaceId, '\uffff'])
      .reverse()
      .toArray();
    return activeOnly(rows, opts.includeDeleted);
  },

  async softDelete(id: string): Promise<void> {
    await this.update(id, { deletedAt: new Date().toISOString() });
  },

  async restore(id: string): Promise<Note> {
    return this.update(id, { deletedAt: null });
  },

  async hardDelete(id: string): Promise<void> {
    await db.notes.delete(id);
    void removeSearchDoc(id);
  },
};