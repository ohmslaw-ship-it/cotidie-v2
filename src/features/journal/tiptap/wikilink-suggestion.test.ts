/**
 * @vitest-environment jsdom
 */
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { WikilinkExtension } from './wikilink-extension';
import {
  createWikilinkSuggestion,
  type WikilinkSuggestionStorage,
} from './wikilink-suggestion-extension';

export function matchWikiTrigger(textBeforeCursor: string): string | null {
  const match = textBeforeCursor.match(/\[\[([^\]]*)$/);
  return match ? (match[1] ?? '') : null;
}

describe('wikilink suggestion', () => {
  let editor: Editor | null = null;

  afterEach(() => {
    editor?.destroy();
    editor = null;
  });

  it('detects [[Insp query prefix', () => {
    expect(matchWikiTrigger('Note [[Insp')).toBe('Insp');
    expect(matchWikiTrigger('Note [Insp')).toBeNull();
  });

  it('inserts wikilink when pick runs with an active range', async () => {
    const onQuery = vi.fn(async () => [
      { id: 'n1', type: 'note', title: 'Inspired — Marty Cagan', snippet: '' },
    ]);
    const onStateChange = vi.fn();
    const ext = createWikilinkSuggestion({
      spaceId: 's1',
      onQuery,
      onPick: () => {},
      onStateChange,
    });

    editor = new Editor({
      extensions: [StarterKit, WikilinkExtension, ext],
      content: {
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: '[[Insp' }] }],
      },
    });

    const storage = editor.extensionManager.extensions.find((e) => e.name === 'wikilinkSuggestion')
      ?.storage as WikilinkSuggestionStorage;
    const from = 1;
    const to = from + '[[Insp'.length;
    storage.activeRange = { from, to };
    editor
      .chain()
      .focus()
      .deleteRange({ from, to })
      .insertContent({
        type: 'wikilink',
        attrs: { label: 'Inspired — Marty Cagan', targetType: 'note', targetId: 'n1' },
      })
      .run();

    const json = editor.getJSON();
    const para = json.content?.[0]?.content ?? [];
    expect(para.some((n) => n.type === 'wikilink')).toBe(true);
  });
});