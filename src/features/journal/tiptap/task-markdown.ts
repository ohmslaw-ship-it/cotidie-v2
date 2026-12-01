import { Extension, InputRule } from '@tiptap/core';

/** Markdown-style task input: "- [ ] " and "[ ] " at line start */
export const TaskMarkdownInput = Extension.create({
  name: 'taskMarkdownInput',

  addInputRules() {
    return [
      new InputRule({
        find: /^\s*(?:-\s*)?\[\s?\]\s$/,
        handler: ({ range, chain }) => {
          chain()
            .deleteRange(range)
            .insertContent({
              type: 'taskList',
              content: [
                {
                  type: 'taskItem',
                  attrs: { checked: false },
                  content: [{ type: 'paragraph' }],
                },
              ],
            })
            .run();
        },
      }),
      new InputRule({
        find: /^\s*(?:-\s*)?\[x\]\s$/i,
        handler: ({ range, chain }) => {
          chain()
            .deleteRange(range)
            .insertContent({
              type: 'taskList',
              content: [
                {
                  type: 'taskItem',
                  attrs: { checked: true },
                  content: [{ type: 'paragraph' }],
                },
              ],
            })
            .run();
        },
      }),
    ];
  },
});