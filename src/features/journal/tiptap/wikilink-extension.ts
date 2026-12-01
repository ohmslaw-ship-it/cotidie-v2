import { mergeAttributes, Node } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';

export type WikilinkAttrs = {
  label: string;
  targetType: string | null;
  targetId: string | null;
};

export const WikilinkExtension = Node.create({
  name: 'wikilink',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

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

  renderHTML({ node, HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-wikilink': 'true',
        class: 'wikilink-pill cursor-pointer text-accent underline decoration-accent-m',
      }),
      node.attrs.label as string,
    ];
  },

  addProseMirrorPlugins() {
    const key = new PluginKey('wikilinkBrackets');
    return [
      new Plugin({
        key,
        props: {
          handleTextInput(view, from, to, text) {
            if (text !== ']') return false;
            const { state } = view;
            const $from = state.doc.resolve(from);
            const before = $from.parent.textBetween(0, $from.parentOffset, undefined, '\ufffc');
            const match = before.match(/\[\[([^\]]+)$/);
            if (!match) return false;
            const label = match[1]!.trim();
            const start = from - match[0].length;
            const nodeType = state.schema.nodes.wikilink;
            if (!nodeType) return false;
            const tr = state.tr.replaceWith(start, to, nodeType.create({ label, targetType: null, targetId: null }));
            view.dispatch(tr);
            return true;
          },
        },
      }),
    ];
  },
});