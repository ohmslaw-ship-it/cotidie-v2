import { z } from 'zod';

import { db } from '../db';
import { docPlainText } from '../plain-text';
import type { Entry } from '../types';
import { entryKindSchema, entrySchema, tipTapJsonSchema } from '../types';
import { hasSubstantiveContent } from '../entry-content';
import { syncEntryLinks } from '../entry-links';
import { extractHashTagsFromDoc } from '../tiptap-doc';
import { indexSearchDoc, removeSearchDoc } from '../search';
import { tagsRepo } from './tags';
import { activeOnly, makeId, onFirstWrite, stamps, touch } from './helpers';

const createSchema = entrySchema
  .omit({
    id: true,
    plainText: true,
    createdAt: true,
    updatedAt: true,
    deletedAt: true,
  })
  .extend({ content: tipTapJsonSchema.optional() });

const updateSchema = entrySchema
  .partial()
  .omit({ id: true, createdAt: true, plainText: true })
  .strict();

const dailySaveLocks = new Map<string, Promise<Entry | null>>();

export type EntryWriteMeta = { clientId: string; forceAfterRev?: number };

function bumpEntryWrite(
  row: Entry,
  clientId: string,
  forceAfterRev?: number,
): Pick<Entry, 'clientId' | 'rev' | 'updatedAt'> {
  const prev = row.rev ?? 0;
  const next =
    forceAfterRev != null ? Math.max(prev, forceAfterRev) + 1 : prev + 1;
  return {
    clientId,
    rev: next,
    updatedAt: new Date().toISOString(),
  };
}

export const entriesRepo = {
  async create(input: z.input<typeof createSchema>): Promise<Entry> {
    const data = createSchema.parse(input);
    await onFirstWrite();

    if (data.kind === 'daily') {
      const dup = await db.entries
        .where('[spaceId+date]')
        .equals([data.spaceId, data.date])
        .filter((e) => e.kind === 'daily' && e.deletedAt == null)
        .first();
      if (dup) {
        throw new Error(`Daily entry already exists for ${data.date} in this space`);
      }
    }

    const plainText = docPlainText(data.content, data.title);
    const row: Entry = {
      id: makeId(),
      plainText,
      deletedAt: null,
      content: (data.content ?? null) as Entry['content'],
      ...stamps(),
      ...data,
      energy: data.energy ?? null,
      kind: data.kind ?? entryKindSchema.parse('daily'),
    };

    await db.entries.add(row);
    void indexSearchDoc({
      id: row.id,
      type: 'entry',
      spaceId: row.spaceId,
      title: row.title,
      plainText: row.plainText,
      tags: row.tags,
    });
    return row;
  },

  async update(
    id: string,
    patch: z.input<typeof updateSchema>,
    meta?: EntryWriteMeta,
  ): Promise<Entry> {
    const existing = await db.entries.get(id);
    if (!existing) throw new Error(`Entry not found: ${id}`);
    const parsed = updateSchema.parse(patch);
    const content = parsed.content !== undefined ? parsed.content : existing.content;
    const title = parsed.title ?? existing.title;
    const plainText =
      parsed.content !== undefined || parsed.title !== undefined
        ? docPlainText(content, title)
        : existing.plainText;
    const row: Entry = {
      ...existing,
      ...parsed,
      content: content as Entry['content'],
      plainText,
      ...(meta
        ? bumpEntryWrite(existing, meta.clientId, meta.forceAfterRev)
        : touch()),
    };
    await db.entries.put(row);
  if (row.deletedAt == null && (parsed.content !== undefined || parsed.title !== undefined)) {
    const mergedTags = new Set(row.tags);
    for (const t of extractHashTagsFromDoc(content)) {
      mergedTags.add(t);
      void tagsRepo.ensure(t);
    }
    if (mergedTags.size !== row.tags.length || [...mergedTags].some((t, i) => row.tags[i] !== t)) {
      const tags = [...mergedTags];
      row.tags = tags;
      await db.entries.update(id, { tags });
    }
    await syncEntryLinks(id, row.spaceId, content);
  }
    if (row.deletedAt == null) {
      void indexSearchDoc({
        id: row.id,
        type: 'entry',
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

  async get(id: string): Promise<Entry | undefined> {
    return db.entries.get(id);
  },

  async getDaily(spaceId: string, date: string): Promise<Entry | undefined> {
    return db.entries
      .where('[spaceId+date]')
      .equals([spaceId, date])
      .filter((e) => e.kind === 'daily' && e.deletedAt == null)
      .first();
  },

  async list(opts: {
    spaceId: string;
    from?: string;
    to?: string;
    includeDeleted?: boolean;
  }): Promise<Entry[]> {
    let rows = await db.entries.where('spaceId').equals(opts.spaceId).toArray();
    if (opts.from) rows = rows.filter((e) => e.date >= opts.from!);
    if (opts.to) rows = rows.filter((e) => e.date <= opts.to!);
    rows = activeOnly(rows, opts.includeDeleted);
    rows.sort((a, b) => (a.date === b.date ? b.updatedAt.localeCompare(a.updatedAt) : b.date.localeCompare(a.date)));
    return rows;
  },

  async softDelete(id: string): Promise<void> {
    await this.update(id, { deletedAt: new Date().toISOString() });
  },

  async restore(id: string): Promise<Entry> {
    const row = await this.update(id, { deletedAt: null });
    void indexSearchDoc({
      id: row.id,
      type: 'entry',
      spaceId: row.spaceId,
      title: row.title,
      plainText: row.plainText,
      tags: row.tags,
    });
    return row;
  },

  async hardDelete(id: string): Promise<void> {
    await db.entries.delete(id);
    void removeSearchDoc(id);
  },

  /**
   * Idempotent daily save: creates at most one row per [spaceId+date] inside a transaction
   * when content is substantive. Returns null if nothing to persist (empty day).
   */
  async saveDailySession(
    spaceId: string,
    date: string,
    opts: {
      entryId?: string | null;
      title: string;
      content: Entry['content'];
      mood: number | null;
      energy: number | null;
      tags: string[];
    },
    meta?: EntryWriteMeta,
  ): Promise<Entry | null> {
    const lockKey = `${spaceId}:${date}`;
    const prev = dailySaveLocks.get(lockKey) ?? Promise.resolve(null);
    const result = prev.then(() => this.saveDailySessionLocked(spaceId, date, opts, meta));
    dailySaveLocks.set(lockKey, result);
    return result;
  },

  async saveDailySessionLocked(
    spaceId: string,
    date: string,
    opts: {
      entryId?: string | null;
      title: string;
      content: Entry['content'];
      mood: number | null;
      energy: number | null;
      tags: string[];
    },
    meta?: EntryWriteMeta,
  ): Promise<Entry | null> {
    const substantive = hasSubstantiveContent(opts.content, opts.title);
    if (!opts.entryId && !substantive) {
      return null;
    }

    let existing: Entry | undefined;
    if (opts.entryId) {
      existing = await db.entries.get(opts.entryId);
    }
    if (!existing) {
      existing = await db.entries
        .where('[spaceId+date]')
        .equals([spaceId, date])
        .filter((e) => e.kind === 'daily' && e.deletedAt == null)
        .first();
    }

    if (existing) {
      return this.update(
        existing.id,
        {
          title: opts.title,
          content: opts.content,
          mood: opts.mood ?? existing.mood,
          energy: opts.energy ?? existing.energy,
          tags: opts.tags,
        },
        meta,
      );
    }

    if (!substantive) return null;

    await onFirstWrite();
    const plainText = docPlainText(opts.content, opts.title);
    const row: Entry = {
      id: makeId(),
      spaceId,
      date,
      kind: 'daily',
      title: opts.title,
      content: opts.content,
      plainText,
      mood: opts.mood,
      energy: opts.energy ?? null,
      tags: opts.tags,
      deletedAt: null,
      clientId: meta?.clientId ?? '',
      rev: 1,
      ...stamps(),
    };
    await db.entries.add(row);
    void indexSearchDoc({
      id: row.id,
      type: 'entry',
      spaceId: row.spaceId,
      title: row.title,
      plainText: row.plainText,
      tags: row.tags,
    });
  await syncEntryLinks(row.id, row.spaceId, row.content);
    return row;
  },
};