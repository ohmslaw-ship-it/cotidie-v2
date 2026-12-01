import { mergeAttributes, Node } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';

import { WikilinkNodeView } from './wikilink-node-view';

export type WikilinkExtensionStorage = {
  onNavigate?: (href: string) => Promise<void>;
};

export const WikilinkExtension = Node.create<WikilinkExtensionStorage>({
  name: 'wikilink',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addStorage() {
    return { onNavigate: undefined };
  },

  addAttributes() {
    return {
      label: { default: '' },
      targetType: { default: null },
      targetId: { default: null },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-wikilink]' }];
  },

  addNodeView() {
    return ReactNodeViewRenderer(WikilinkNodeView);
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-wikilink': 'true',
        class: 'wikilink-pill',
      }),
      node.attrs.label as string,
    ];
  },
});