import { mergeAttributes, Node } from '@tiptap/core';

export const JournalImage = Node.create({
  name: 'journalImage',
  group: 'block',
  atom: true,

  addAttributes() {
    return {
      assetId: { default: null },
      alt: { default: '' },
    };
  },

  parseHTML() {
    return [{ tag: 'img[data-asset-id]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['img', mergeAttributes(HTMLAttributes, { 'data-asset-id': HTMLAttributes.assetId, class: 'max-w-full rounded-lg' })];
  },
});