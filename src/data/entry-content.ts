import { docPlainText } from './plain-text';

export const EMPTY_DOC = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
} as const;

export function hasSubstantiveContent(
  content: unknown,
  title?: string,
): boolean {
  const trimmedTitle = title?.trim() ?? '';
  if (trimmedTitle && trimmedTitle !== 'Untitled') return true;
  const plain = docPlainText(content).trim();
  return plain.length > 0;
}

export function isEmptyEditorDoc(content: unknown): boolean {
  if (!content || typeof content !== 'object') return true;
  const doc = content as { content?: unknown[] };
  if (!Array.isArray(doc.content) || doc.content.length === 0) return true;
  return !hasSubstantiveContent(content);
}