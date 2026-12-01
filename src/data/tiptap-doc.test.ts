import { describe, expect, it } from 'vitest';

import { extractHashTagsFromDoc, extractWikilinksFromDoc } from './tiptap-doc';

describe('tiptap-doc', () => {
  it('extracts wikilink nodes and bracket text', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'wikilink', attrs: { label: 'Razorpay' } },
            { type: 'text', text: ' see [[Fallback]]' },
          ],
        },
      ],
    };
    const links = extractWikilinksFromDoc(doc);
    expect(links.map((l) => l.label)).toEqual(expect.arrayContaining(['Razorpay', 'Fallback']));
  });

  it('extracts hash tags from text', () => {
    const doc = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Today #health and #focus' }] }],
    };
    expect(extractHashTagsFromDoc(doc).sort()).toEqual(['focus', 'health']);
  });
});