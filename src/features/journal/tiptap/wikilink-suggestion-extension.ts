import { type Editor, Extension } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import Suggestion, { type SuggestionOptions } from '@tiptap/suggestion';

export type WikilinkHit = { id: string; type: string; title: string; snippet?: string };

export type WikilinkSuggestionProps = {
  spaceId: string;
  onQuery: (query: string) => Promise<WikilinkHit[]>;
  onPick: (item: WikilinkHit) => void;
  onStateChange?: (state: {
    active: boolean;
    query: string;
    items: WikilinkHit[];
    range: { from: number; to: number } | null;
  }) => void;
};

export const wikilinkSuggestionKey = new PluginKey('wikilinkSuggestion');

export type WikilinkSuggestionStorage = {
  activeRange: { from: number; to: number } | null;
  pick: (item: WikilinkHit) => void;
};

export function createWikilinkSuggestion(opts: WikilinkSuggestionProps) {
  let editorRef: Editor | null = null;
  const bucket: WikilinkSuggestionStorage = {
    activeRange: null,
    pick: (item) => {
      const editor = editorRef;
      const range = bucket.activeRange;
      if (!editor || !range) return;
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: 'wikilink',
          attrs: { label: item.title, targetType: item.type, targetId: item.id },
        })
        .run();
      opts.onPick(item);
      bucket.activeRange = null;
      opts.onStateChange?.({ active: false, query: '', items: [], range: null });
    },
  };

  return Extension.create<WikilinkSuggestionProps, WikilinkSuggestionStorage>({
    name: 'wikilinkSuggestion',
    addStorage() {
      return bucket;
    },
    onCreate() {
      editorRef = this.editor;
    },
    onDestroy() {
      editorRef = null;
    },
    addProseMirrorPlugins() {
      editorRef = this.editor;
      const suggestion = {
        editor: this.editor,
        char: '[',
        allowSpaces: true,
        startOfLine: false,
        allowedPrefixes: null,
        pluginKey: wikilinkSuggestionKey,
        findSuggestionMatch({
          $position,
        }: {
          $position: import('@tiptap/pm/model').ResolvedPos;
        }) {
          const from = Math.max(0, $position.pos - 120);
          const text = $position.doc.textBetween(from, $position.pos, '\n', '\ufffc');
          const match = text.match(/\[\[([^\]]*)$/);
          if (!match) return null;
          const query = match[1] ?? '';
          const triggerFrom = $position.pos - match[0].length;
          return {
            range: { from: triggerFrom, to: $position.pos },
            query,
            text: match[0],
          };
        },
        items: ({ query }: { query: string }) => opts.onQuery(query),
        command: ({
          editor,
          range,
          props,
        }: {
          editor: Editor;
          range: { from: number; to: number };
          props: WikilinkHit;
        }) => {
          editor
            .chain()
            .focus()
            .deleteRange(range)
            .insertContent({
              type: 'wikilink',
              attrs: { label: props.title, targetType: props.type, targetId: props.id },
            })
            .run();
          opts.onPick(props);
        },
        render: () => ({
          onStart: (props: { query: string; items: WikilinkHit[]; range: { from: number; to: number } }) => {
            bucket.activeRange = props.range;
            opts.onStateChange?.({
              active: true,
              query: props.query,
              items: props.items,
              range: props.range,
            });
          },
          onUpdate: (props: { query: string; items: WikilinkHit[]; range: { from: number; to: number } }) => {
            bucket.activeRange = props.range;
            opts.onStateChange?.({
              active: true,
              query: props.query,
              items: props.items,
              range: props.range,
            });
          },
          onExit: () => {
            bucket.activeRange = null;
            opts.onStateChange?.({ active: false, query: '', items: [], range: null });
          },
          onKeyDown: (props: { event: KeyboardEvent }) => {
            if (props.event.key === 'Escape') {
              props.event.preventDefault();
              return true;
            }
            return false;
          },
        }),
      } satisfies SuggestionOptions<WikilinkHit>;

      return [Suggestion(suggestion)];
    },
  });
}