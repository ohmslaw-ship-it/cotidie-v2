import { z } from 'zod';

import { db } from '../db';
import type { Project } from '../types';
import { projectSchema } from '../types';
import { indexSearchDoc, removeSearchDoc } from '../search';
import { activeOnly, makeId, onFirstWrite, stamps, touch } from './helpers';

const createSchema = projectSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
});

const updateSchema = projectSchema
  .partial()
  .omit({ id: true, createdAt: true })
  .strict();

export const projectsRepo = {
  async create(input: z.input<typeof createSchema>): Promise<Project> {
    const data = createSchema.parse(input);
    await onFirstWrite();
    const row: Project = {
      id: makeId(),
      deletedAt: null,
      ...stamps(),
      ...data,
      status: data.status ?? 'active',
    };
    await db.projects.add(row);
    void indexSearchDoc({
      id: row.id,
      type: 'project',
      spaceId: row.spaceId,
      title: row.name,
      plainText: row.status,
      tags: [],
    });
    return row;
  },

  async update(id: string, patch: z.input<typeof updateSchema>): Promise<Project> {
    const existing = await db.projects.get(id);
    if (!existing) throw new Error(`Project not found: ${id}`);
    const parsed = updateSchema.parse(patch);
    const row: Project = { ...existing, ...parsed, ...touch() };
    await db.projects.put(row);
    if (row.deletedAt == null) {
      void indexSearchDoc({
        id: row.id,
        type: 'project',
        spaceId: row.spaceId,
        title: row.name,
        plainText: row.status,
        tags: [],
      });
    } else {
      void removeSearchDoc(row.id);
    }
    return row;
  },

  async get(id: string): Promise<Project | undefined> {
    return db.projects.get(id);
  },

  async list(opts: { spaceId: string; includeDeleted?: boolean }): Promise<Project[]> {
    const rows = await db.projects
      .where('[spaceId+updatedAt]')
      .between([opts.spaceId, ''], [opts.spaceId, '\uffff'])
      .reverse()
      .toArray();
    return activeOnly(rows, opts.includeDeleted);
  },

  async softDelete(id: string): Promise<void> {
    await this.update(id, { deletedAt: new Date().toISOString() });
  },

  async restore(id: string): Promise<Project> {
    return this.update(id, { deletedAt: null });
  },

  async hardDelete(id: string): Promise<void> {
    await db.projects.delete(id);
    void removeSearchDoc(id);
  },
};