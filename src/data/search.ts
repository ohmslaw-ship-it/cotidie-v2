import MiniSearch from 'minisearch';

import { db } from './db';
import type { SearchableType } from './types';
import type { SearchDoc } from './search.worker';

export type { SearchDoc };

export type SearchHit = {
  id: string;
  type: SearchableType;
  spaceId: string;
  title: string;
  snippet: string;
  score: number;
};

export type SearchOptions = {
  types?: SearchableType[];
  spaceId?: string;
  limit?: number;
};

let worker: Worker | null = null;
let workerReady: Promise<void> | null = null;
let requestSeq = 0;
const pending = new Map<number, (hits: SearchHit[]) => void>();
let inProcessIndex: MiniSearch<SearchDoc> | null = null;
const useInProcess =
  typeof Worker === 'undefined' || import.meta.env.MODE === 'test' || import.meta.env.VITEST;

function makeInProcessIndex() {
  return new MiniSearch<SearchDoc>({
    fields: ['title', 'plainText', 'tags'],
    storeFields: ['id', 'type', 'spaceId', 'title', 'plainText', 'tags'],
    idField: 'id',
    tokenize: (string) =>
      string
        .toLowerCase()
        .split(/[\s\-[\]]+/)
        .filter((t) => t.length > 0),
    searchOptions: { boost: { title: 3, tags: 2, plainText: 1 }, fuzzy: 0.2, prefix: true },
  });
}

function combineForQuery(q: string): 'AND' | 'OR' {
  const parts = q.trim().split(/\s+/).filter(Boolean);
  return parts.length > 1 ? 'AND' : 'OR';
}

function inProcessSearch(
  query: string,
  opts: SearchOptions,
): SearchHit[] {
  if (!inProcessIndex) return [];
  const q = query.trim();
  if (!q) return [];
  let results = inProcessIndex.search(q, { combineWith: combineForQuery(q) });
  if (opts.types?.length) {
    const set = new Set(opts.types);
    results = results.filter((r) => set.has(r.type as SearchDoc['type']));
  }
  if (opts.spaceId) results = results.filter((r) => r.spaceId === opts.spaceId);
  const limit = opts.limit ?? 25;
  return results.slice(0, limit).map((r) => ({
    id: String(r.id),
    type: r.type as SearchHit['type'],
    spaceId: String(r.spaceId),
    title: String(r.title ?? ''),
    snippet: String(r.plainText ?? r.title ?? ''),
    score: r.score,
  }));
}

function getWorker(): Worker {
  if (useInProcess) {
    throw new Error('Worker disabled');
  }
  if (!worker) {
    worker = new Worker(new URL('./search.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (ev: MessageEvent<{ requestId: number; hits: SearchHit[] }>) => {
      const cb = pending.get(ev.data.requestId);
      if (cb) {
        pending.delete(ev.data.requestId);
        cb(ev.data.hits);
      }
    };
  }
  return worker;
}

async function loadAllDocs(): Promise<SearchDoc[]> {
  const docs: SearchDoc[] = [];
  const [entries, notes, tasks, projects] = await Promise.all([
    db.entries.filter((e) => e.deletedAt == null).toArray(),
    db.notes.filter((n) => n.deletedAt == null).toArray(),
    db.tasks.filter((t) => t.deletedAt == null).toArray(),
    db.projects.filter((p) => p.deletedAt == null).toArray(),
  ]);
  for (const e of entries) {
    docs.push({
      id: e.id,
      type: 'entry',
      spaceId: e.spaceId,
      title: e.title,
      plainText: e.plainText,
      tags: e.tags,
    });
  }
  for (const n of notes) {
    docs.push({
      id: n.id,
      type: 'note',
      spaceId: n.spaceId,
      title: n.title,
      plainText: n.plainText,
      tags: n.tags,
    });
  }
  for (const t of tasks) {
    docs.push({
      id: t.id,
      type: 'task',
      spaceId: t.spaceId,
      title: t.title,
      plainText: t.notes,
      tags: t.tags,
    });
  }
  for (const p of projects) {
    docs.push({
      id: p.id,
      type: 'project',
      spaceId: p.spaceId,
      title: p.name,
      plainText: p.status,
      tags: [],
    });
  }
  return docs;
}

async function ensureWorker(): Promise<void> {
  if (workerReady) return workerReady;
  workerReady = (async () => {
    const docs = await loadAllDocs();
    if (useInProcess) {
      inProcessIndex = makeInProcessIndex();
      if (docs.length) inProcessIndex.addAll(docs);
      return;
    }
    const w = getWorker();
    w.postMessage({ type: 'init', docs });
  })();
  return workerReady;
}

export async function rebuildSearchIndex(): Promise<void> {
  workerReady = null;
  inProcessIndex = null;
  if (worker) {
    worker.terminate();
    worker = null;
  }
  await ensureWorker();
}

export function indexSearchDoc(doc: SearchDoc): void {
  void ensureWorker().then(() => {
    if (useInProcess) {
      if (!inProcessIndex) return;
      try {
        inProcessIndex.replace(doc);
      } catch {
        inProcessIndex.add(doc);
      }
      return;
    }
    getWorker().postMessage({ type: 'replace', docs: [doc] });
  });
}

export function removeSearchDoc(id: string): void {
  void ensureWorker().then(() => {
    if (useInProcess) {
      if (!inProcessIndex) return;
      try {
        inProcessIndex.discard(id);
      } catch {
        /* not indexed */
      }
      return;
    }
    getWorker().postMessage({ type: 'remove', ids: [id] });
  });
}

export async function search(query: string, opts: SearchOptions = {}): Promise<SearchHit[]> {
  await ensureWorker();
  if (useInProcess) return inProcessSearch(query, opts);
  const w = getWorker();
  const requestId = ++requestSeq;
  const limit = opts.limit ?? 25;
  return new Promise((resolve) => {
    pending.set(requestId, resolve);
    w.postMessage({
      type: 'search',
      requestId,
      query,
      limit,
      types: opts.types,
      spaceId: opts.spaceId,
    });
  });
}

export function pathForHit(hit: SearchHit): string {
  switch (hit.type) {
    case 'entry':
      return `/journal/${hit.id}`;
    case 'note':
      return `/notes/${hit.id}`;
    case 'task':
      return `/tasks/${hit.id}`;
    case 'project':
      return `/projects/${hit.id}`;
    default:
      return '/today';
  }
}