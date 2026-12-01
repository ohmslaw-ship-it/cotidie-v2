import { describe, expect, it } from 'vitest';

import { docPlainText, tiptapToPlainText } from './plain-text';

describe('plain-text', () => {
  it('extracts nested TipTap text', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Hello' }, { type: 'text', text: 'world' }],
        },
      ],
    };
    expect(tiptapToPlainText(doc)).toContain('Hello');
    expect(docPlainText(doc)).toBe('Hello world');
  });

  it('falls back to title when empty', () => {
    expect(docPlainText(null, 'Title only')).toBe('Title only');
  });

  it('reads wikilink labels', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'wikilink', attrs: { label: 'Note title' } }],
        },
      ],
    };
    expect(docPlainText(doc)).toBe('Note title');
  });
});