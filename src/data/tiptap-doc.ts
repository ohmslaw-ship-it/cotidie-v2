import type { LinkEntityType } from './types';

export type WikilinkRef = {
  label: string;
  targetType?: LinkEntityType;
  targetId?: string;
};

export type TipTapNode = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  content?: TipTapNode[];
  marks?: { type: string; attrs?: Record<string, unknown> }[];
};

function walkNodes(node: unknown, visit: (n: TipTapNode) => void): void {
  if (!node || typeof node !== 'object') return;
  const n = node as TipTapNode;
  visit(n);
  if (Array.isArray(n.content)) {
    for (const child of n.content) walkNodes(child, visit);
  }
}

/** Wikilink nodes and legacy [[Title]] in plain text nodes. */
export function extractWikilinksFromDoc(content: unknown): WikilinkRef[] {
  const out: WikilinkRef[] = [];
  const seen = new Set<string>();

  const push = (ref: WikilinkRef) => {
    const key = `${ref.targetType ?? ''}:${ref.targetId ?? ''}:${ref.label}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(ref);
  };

  walkNodes(content, (n) => {
    if (n.type === 'wikilink') {
      const label = String(n.attrs?.label ?? '');
      push({
        label,
        targetType: n.attrs?.targetType as LinkEntityType | undefined,
        targetId: n.attrs?.targetId as string | undefined,
      });
    }
    if (n.type === 'text' && typeof n.text === 'string') {
      const re = /\[\[([^\]]+)\]\]/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(n.text))) {
        push({ label: m[1]!.trim() });
      }
    }
  });
  return out;
}

/** #hashtag marks in text (inline tag mentions). */
export function extractHashTagsFromDoc(content: unknown): string[] {
  const tags = new Set<string>();
  walkNodes(content, (n) => {
    if (n.type === 'text' && typeof n.text === 'string') {
      const re = /(?:^|[\s(])#([a-z0-9_-]+)/gi;
      let m: RegExpExecArray | null;
      while ((m = re.exec(n.text))) tags.add(m[1]!.toLowerCase());
    }
    if (n.marks?.some((mk) => mk.type === 'tag')) {
      const label = n.marks.find((mk) => mk.type === 'tag')?.attrs?.tag;
      if (typeof label === 'string') tags.add(label.toLowerCase());
    }
  });
  return [...tags];
}

export function wikilinkNode(label: string, targetType?: LinkEntityType, targetId?: string): TipTapNode {
  return {
    type: 'wikilink',
    attrs: { label, targetType: targetType ?? null, targetId: targetId ?? null },
  };
}

export function paragraphFromParts(parts: TipTapNode[]): TipTapNode {
  return { type: 'paragraph', content: parts.length ? parts : undefined };
}

export function textNode(text: string): TipTapNode {
  return { type: 'text', text };
}

/** Parse prose with [[wikilinks]] into TipTap paragraph content. */
export function inlineFromMarkdownish(text: string): TipTapNode[] {
  const re = /\[\[([^\]]+)\]\]/g;
  const parts: TipTapNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(textNode(text.slice(last, m.index)));
    parts.push(wikilinkNode(m[1]!.trim()));
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(textNode(text.slice(last)));
  return parts.length ? parts : [textNode(text)];
}

export function tipTapDocFromBlocks(blocks: TipTapNode[]): { type: 'doc'; content: TipTapNode[] } {
  return { type: 'doc', content: blocks };
}

export function heading(level: 1 | 2 | 3, text: string): TipTapNode {
  return { type: 'heading', attrs: { level }, content: [textNode(text)] };
}

export function bulletList(items: string[]): TipTapNode {
  return {
    type: 'bulletList',
    content: items.map((t) => ({
      type: 'listItem',
      content: [{ type: 'paragraph', content: [textNode(t)] }],
    })),
  };
}

export function taskList(items: { text: string; checked: boolean }[]): TipTapNode {
  return {
    type: 'taskList',
    content: items.map((it) => ({
      type: 'taskItem',
      attrs: { checked: it.checked },
      content: [{ type: 'paragraph', content: inlineFromMarkdownish(it.text) }],
    })),
  };
}

export function blockquote(text: string): TipTapNode {
  return { type: 'blockquote', content: [{ type: 'paragraph', content: inlineFromMarkdownish(text) }] };
}

export function richJournalDoc(
  titleLine: string,
  sections: {
    heading?: string;
    paragraphs?: string[];
    bullets?: string[];
    todos?: { text: string; checked: boolean }[];
    quote?: string;
  }[],
): { type: 'doc'; content: TipTapNode[] } {
  const content: TipTapNode[] = [heading(1, titleLine)];
  for (const s of sections) {
    if (s.heading) content.push(heading(2, s.heading));
    for (const p of s.paragraphs ?? []) {
      content.push({ type: 'paragraph', content: inlineFromMarkdownish(p) });
    }
    if (s.bullets?.length) content.push(bulletList(s.bullets));
    if (s.todos?.length) content.push(taskList(s.todos));
    if (s.quote) content.push(blockquote(s.quote));
  }
  return tipTapDocFromBlocks(content);
}