import { useLiveQuery } from 'dexie-react-hooks';

import { db } from '@/data/db';
import type { LinkEntityType } from '@/data/types';
import type { IconName } from '@/lib/icons';

export type ResolvedLinkCard = {
  linkId: string;
  direction: 'out' | 'in';
  type: LinkEntityType;
  id: string;
  title: string;
  snippet: string;
  deleted: boolean;
  href: string;
};

const TYPE_ICON: Record<LinkEntityType, IconName> = {
  note: 'FileText',
  entry: 'Pencil',
  task: 'Circle',
  project: 'FolderKanban',
};

export function linkTypeIconName(type: LinkEntityType): IconName {
  return TYPE_ICON[type] ?? 'Circle';
}

/** @deprecated Use linkTypeIconName with AppIcon */
export function linkTypeIcon(type: LinkEntityType): string {
  return linkTypeIconName(type);
}

async function resolveEntity(
  type: LinkEntityType,
  id: string,
): Promise<{ title: string; snippet: string; deleted: boolean; href: string }> {
  switch (type) {
    case 'note': {
      const row = await db.notes.get(id);
      if (!row || row.deletedAt) {
        return { title: 'Deleted note', snippet: '', deleted: true, href: '/notes' };
      }
      return {
        title: row.title,
        snippet: row.plainText.slice(0, 120),
        deleted: false,
        href: `/notes/${row.id}`,
      };
    }
    case 'task': {
      const row = await db.tasks.get(id);
      if (!row || row.deletedAt) {
        return { title: 'Deleted task', snippet: '', deleted: true, href: '/tasks' };
      }
      return {
        title: row.title,
        snippet: row.notes.slice(0, 120),
        deleted: false,
        href: `/tasks/${row.id}`,
      };
    }
    case 'project': {
      const row = await db.projects.get(id);
      if (!row || row.deletedAt) {
        return { title: 'Deleted project', snippet: '', deleted: true, href: '/projects' };
      }
      return {
        title: row.name,
        snippet: row.status,
        deleted: false,
        href: `/projects/${row.id}`,
      };
    }
    case 'entry': {
      const row = await db.entries.get(id);
      if (!row || row.deletedAt) {
        return { title: 'Deleted entry', snippet: '', deleted: true, href: '/journal' };
      }
      return {
        title: row.title || row.date,
        snippet: row.plainText.slice(0, 120),
        deleted: false,
        href: row.kind === 'daily' ? `/journal/${row.date}` : `/journal/e/${row.id}`,
      };
    }
    default:
      return { title: id, snippet: '', deleted: true, href: '/' };
  }
}

export function useResolvedEntryLinks(entryId: string | undefined) {
  return useLiveQuery(async () => {
    if (!entryId) return [] as ResolvedLinkCard[];
    const [backlinks, outlinks] = await Promise.all([
      db.links.where('[toType+toId]').equals(['entry', entryId]).toArray(),
      db.links.where('[fromType+fromId]').equals(['entry', entryId]).toArray(),
    ]);
    const cards: ResolvedLinkCard[] = [];
    for (const l of outlinks) {
      const meta = await resolveEntity(l.toType, l.toId);
      cards.push({
        linkId: l.id,
        direction: 'out',
        type: l.toType,
        id: l.toId,
        ...meta,
      });
    }
    for (const l of backlinks) {
      const meta = await resolveEntity(l.fromType, l.fromId);
      cards.push({
        linkId: l.id,
        direction: 'in',
        type: l.fromType,
        id: l.fromId,
        ...meta,
      });
    }
    return cards;
  }, [entryId]);
}