import { z } from 'zod';

import { db } from '../db';
import type { Task } from '../types';
import { taskSchema, taskStatusSchema } from '../types';
import { indexSearchDoc, removeSearchDoc } from '../search';
import { activeOnly, makeId, onFirstWrite, stamps, touch } from './helpers';
import { todayYmd } from '../ids';

const createSchema = taskSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
  doneAt: true,
});

const updateSchema = taskSchema
  .partial()
  .omit({ id: true, createdAt: true })
  .strict();

export const tasksRepo = {
  async create(input: z.input<typeof createSchema>): Promise<Task> {
    const data = createSchema.parse(input);
    await onFirstWrite();
    const row: Task = {
      id: makeId(),
      deletedAt: null,
      doneAt: data.status === 'done' ? new Date().toISOString() : null,
      ...stamps(),
      ...data,
      status: data.status ?? taskStatusSchema.parse('todo'),
      priority: data.priority ?? 0,
      order: data.order ?? 0,
      tags: data.tags ?? [],
      notes: data.notes ?? '',
    };
    await db.tasks.add(row);
    void indexSearchDoc({
      id: row.id,
      type: 'task',
      spaceId: row.spaceId,
      title: row.title,
      plainText: row.notes,
      tags: row.tags,
    });
    return row;
  },

  async update(id: string, patch: z.input<typeof updateSchema>): Promise<Task> {
    const existing = await db.tasks.get(id);
    if (!existing) throw new Error(`Task not found: ${id}`);
    const parsed = updateSchema.parse(patch);
    let doneAt = existing.doneAt;
    if (parsed.status === 'done' && existing.status !== 'done') {
      doneAt = new Date().toISOString();
    } else if (parsed.status && parsed.status !== 'done') {
      doneAt = null;
    }
    const row: Task = { ...existing, ...parsed, doneAt, ...touch() };
    await db.tasks.put(row);
    if (row.deletedAt == null) {
      void indexSearchDoc({
        id: row.id,
        type: 'task',
        spaceId: row.spaceId,
        title: row.title,
        plainText: row.notes,
        tags: row.tags,
      });
    } else {
      void removeSearchDoc(row.id);
    }
    return row;
  },

  async get(id: string): Promise<Task | undefined> {
    return db.tasks.get(id);
  },

  async list(opts: {
    spaceId: string;
    status?: Task['status'];
    due?: 'today' | 'overdue' | 'any';
    includeDeleted?: boolean;
  }): Promise<Task[]> {
    const today = todayYmd();
    let rows: Task[];
    if (opts.status) {
      rows = await db.tasks
        .where('[spaceId+status]')
        .equals([opts.spaceId, opts.status])
        .toArray();
    } else {
      rows = await db.tasks.where('spaceId').equals(opts.spaceId).toArray();
    }
    rows = activeOnly(rows, opts.includeDeleted);
    if (opts.due === 'today') {
      rows = rows.filter((t) => t.dueDate === today && t.status !== 'done');
    } else if (opts.due === 'overdue') {
      rows = rows.filter((t) => t.dueDate && t.dueDate < today && t.status !== 'done');
    }
    rows.sort((a, b) => a.order - b.order || b.updatedAt.localeCompare(a.updatedAt));
    return rows;
  },

  async softDelete(id: string): Promise<void> {
    await this.update(id, { deletedAt: new Date().toISOString() });
  },

  async restore(id: string): Promise<Task> {
    return this.update(id, { deletedAt: null });
  },

  async hardDelete(id: string): Promise<void> {
    await db.tasks.delete(id);
    void removeSearchDoc(id);
  },
};