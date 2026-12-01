import { db } from './db';
import { extractWikilinksFromDoc } from './tiptap-doc';
import type { Link, LinkEntityType } from './types';
import { makeId, stamps } from './repos/helpers';

export type ResolvedLink = {
  toType: LinkEntityType;
  toId: string;
};

async function resolveLabel(
  spaceId: string,
  label: string,
): Promise<ResolvedLink | undefined> {
  const q = label.trim().toLowerCase();
  if (!q) return undefined;

  const note = await db.notes
    .where('spaceId')
    .equals(spaceId)
    .filter((n) => n.deletedAt == null && n.title.toLowerCase() === q)
    .first();
  if (note) return { toType: 'note', toId: note.id };

  const prefix = q.split(' —')[0]!;
  const noteLoose = await db.notes
    .where('spaceId')
    .equals(spaceId)
    .filter(
      (n) =>
        n.deletedAt == null &&
        (n.title.toLowerCase().startsWith(prefix) || n.title.toLowerCase().includes(q)),
    )
    .first();
  if (noteLoose) return { toType: 'note', toId: noteLoose.id };

  const task = await db.tasks
    .where('spaceId')
    .equals(spaceId)
    .filter((t) => t.deletedAt == null && t.title.toLowerCase() === q)
    .first();
  if (task) return { toType: 'task', toId: task.id };

  const project = await db.projects
    .where('spaceId')
    .equals(spaceId)
    .filter((p) => p.deletedAt == null && p.name.toLowerCase() === q)
    .first();
  if (project) return { toType: 'project', toId: project.id };

  const entry = await db.entries
    .where('spaceId')
    .equals(spaceId)
    .filter((e) => e.deletedAt == null && e.title.toLowerCase() === q)
    .first();
  if (entry) return { toType: 'entry', toId: entry.id };

  return undefined;
}

export async function resolveWikilinksInDoc(
  spaceId: string,
  content: unknown,
): Promise<ResolvedLink[]> {
  const refs = extractWikilinksFromDoc(content);
  const out: ResolvedLink[] = [];
  const seen = new Set<string>();

  for (const ref of refs) {
    let resolved: ResolvedLink | undefined;
    if (ref.targetType && ref.targetId) {
      resolved = { toType: ref.targetType, toId: ref.targetId };
    } else {
      resolved = await resolveLabel(spaceId, ref.label);
    }
    if (!resolved) continue;
    const key = `${resolved.toType}:${resolved.toId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(resolved);
  }
  return out;
}

function linkKey(fromType: Link['fromType'], fromId: string, toType: Link['toType'], toId: string) {
  return `${fromType}:${fromId}->${toType}:${toId}`;
}

export type LinkSyncDiff = { added: ResolvedLink[]; removed: ResolvedLink[] };

export async function syncEntryLinks(
  entryId: string,
  spaceId: string,
  content: unknown,
): Promise<LinkSyncDiff> {
  const desired = await resolveWikilinksInDoc(spaceId, content);
  const existing = await db.links.where('[fromType+fromId]').equals(['entry', entryId]).toArray();

  const desiredKeys = new Set(desired.map((d) => linkKey('entry', entryId, d.toType, d.toId)));
  const existingKeys = new Set(
    existing.map((l) => linkKey(l.fromType, l.fromId, l.toType, l.toId)),
  );

  const added = desired.filter(
    (d) => !existingKeys.has(linkKey('entry', entryId, d.toType, d.toId)),
  );
  const removed: ResolvedLink[] = [];
  const toDelete: string[] = [];

  for (const l of existing) {
    const key = linkKey(l.fromType, l.fromId, l.toType, l.toId);
    if (!desiredKeys.has(key)) {
      removed.push({ toType: l.toType, toId: l.toId });
      toDelete.push(l.id);
    }
  }

  await db.transaction('rw', db.links, async () => {
    for (const id of toDelete) await db.links.delete(id);
    for (const d of added) {
      await db.links.add({
        id: makeId(),
        fromType: 'entry',
        fromId: entryId,
        toType: d.toType,
        toId: d.toId,
        ...stamps(),
      });
    }
  });

  return { added, removed };
}