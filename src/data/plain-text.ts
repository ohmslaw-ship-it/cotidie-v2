/** Extract plain text from TipTap / ProseMirror JSON without TipTap at runtime. */
export function tiptapToPlainText(content: unknown): string {
  if (content == null) return '';
  if (typeof content === 'string') return content;
  if (typeof content !== 'object') return String(content);

  const node = content as {
    type?: string;
    text?: string;
    content?: unknown[];
  };

  if (node.type === 'wikilink') {
    const label = (node as { attrs?: { label?: string } }).attrs?.label;
    return typeof label === 'string' ? label : '';
  }

  if (node.type === 'text' && typeof node.text === 'string') {
    return node.text;
  }

  const parts: string[] = [];
  if (Array.isArray(node.content)) {
    for (const child of node.content) {
      const t = tiptapToPlainText(child);
      if (t) parts.push(t);
    }
  }

  const block = ['paragraph', 'heading', 'blockquote', 'listItem', 'codeBlock'].includes(
    node.type ?? '',
  );
  return parts.join(block ? ' ' : '');
}

export function docPlainText(content: unknown, fallback = ''): string {
  const text = tiptapToPlainText(content).replace(/\s+/g, ' ').trim();
  return text || fallback;
}