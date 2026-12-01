import MiniSearch from 'minisearch';

export type SearchDoc = {
  id: string;
  type: 'entry' | 'note' | 'task' | 'project';
  spaceId: string;
  title: string;
  plainText: string;
  tags: string[];
};

type WorkerMsg =
  | { type: 'init'; docs: SearchDoc[] }
  | { type: 'add'; docs: SearchDoc[] }
  | { type: 'remove'; ids: string[] }
  | { type: 'replace'; docs: SearchDoc[] }
  | {
      type: 'search';
      requestId: number;
      query: string;
      limit: number;
      types?: SearchDoc['type'][];
      spaceId?: string;
    };

type SearchHit = {
  id: string;
  type: SearchDoc['type'];
  spaceId: string;
  title: string;
  snippet: string;
  score: number;
};

let index: MiniSearch<SearchDoc> | null = null;

function makeIndex(): MiniSearch<SearchDoc> {
  return new MiniSearch({
    fields: ['title', 'plainText', 'tags'],
    storeFields: ['id', 'type', 'spaceId', 'title', 'plainText', 'tags'],
    idField: 'id',
    tokenize: (string) =>
      string
        .toLowerCase()
        .split(/[\s\-[\]]+/)
        .filter((t) => t.length > 0),
    searchOptions: {
      boost: { title: 3, tags: 2, plainText: 1 },
      fuzzy: 0.2,
      prefix: true,
    },
  });
}

function combineForQuery(q: string): 'AND' | 'OR' {
  const parts = q.trim().split(/\s+/).filter(Boolean);
  return parts.length > 1 ? 'AND' : 'OR';
}

function snippet(text: string, query: string, max = 120): string {
  const lower = text.toLowerCase();
  const q = query.toLowerCase().trim();
  const i = q ? lower.indexOf(q.split(/\s+/)[0] ?? '') : -1;
  if (i < 0) return text.slice(0, max) + (text.length > max ? '…' : '');
  const start = Math.max(0, i - 24);
  const chunk = text.slice(start, start + max);
  return (start > 0 ? '…' : '') + chunk + (start + max < text.length ? '…' : '');
}

self.onmessage = (ev: MessageEvent<WorkerMsg>) => {
  const msg = ev.data;
  if (msg.type === 'init') {
    index = makeIndex();
    if (msg.docs.length) index.addAll(msg.docs);
    return;
  }
  if (!index) index = makeIndex();

  if (msg.type === 'add') {
    index.addAll(msg.docs);
    return;
  }
  if (msg.type === 'remove') {
    for (const id of msg.ids) index.discard(id);
    return;
  }
  if (msg.type === 'replace') {
    for (const doc of msg.docs) {
      try {
        index.replace(doc);
      } catch {
        index.add(doc);
      }
    }
    return;
  }
  if (msg.type === 'search') {
    const q = msg.query.trim();
    if (!q) {
      self.postMessage({ requestId: msg.requestId, hits: [] as SearchHit[] });
      return;
    }
    let results = index.search(q, { combineWith: combineForQuery(q) });
    if (msg.types?.length) {
      const set = new Set(msg.types);
      results = results.filter((r) => set.has(r.type as SearchDoc['type']));
    }
    if (msg.spaceId) {
      results = results.filter((r) => r.spaceId === msg.spaceId);
    }
    results = results.slice(0, msg.limit);
    const hits: SearchHit[] = results.map((r) => {
      const title = String(r.title ?? '');
      const plain = String(r.plainText ?? '');
      return {
        id: String(r.id),
        type: r.type as SearchDoc['type'],
        spaceId: String(r.spaceId),
        title,
        snippet: snippet(`${title} ${plain}`.trim(), q),
        score: r.score,
      };
    });
    self.postMessage({ requestId: msg.requestId, hits });
  }
};