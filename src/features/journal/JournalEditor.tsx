import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import Typography from '@tiptap/extension-typography';
import StarterKit from '@tiptap/starter-kit';
import { EditorContent, useEditor } from '@tiptap/react';
import { Markdown } from 'tiptap-markdown';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { search } from '@/data/search';
import { assetsRepo, assetObjectUrl } from '@/data/repos/assets';
import { notesRepo } from '@/data/repos/notes';
import { settingsRepo } from '@/data/repos/settings';
import { DEFAULT_JOURNAL_TEMPLATES } from '@/features/journal/journal-prompts';
import { cn } from '@/lib/cn';

import { Callout } from './tiptap/callout';
import { JournalImage } from './tiptap/journal-image';
import { TaskMarkdownInput } from './tiptap/task-markdown';
import { WikilinkExtension } from './tiptap/wikilink-extension';
import { WikilinkSuggestionList, type WikilinkSuggestionListRef } from './tiptap/wikilink-suggestion';

export type EditorBridge = {
  forceSave: () => void;
  insertTemplate: (key: keyof typeof DEFAULT_JOURNAL_TEMPLATES) => void;
};

type Props = {
  sessionKey: string;
  spaceId: string;
  journalDate: string;
  title: string;
  content: unknown;
  editable: boolean;
  onTitleChange: (title: string) => void;
  onDocChange: (json: unknown) => void;
  onBeforeNavigate?: () => Promise<void>;
  bridgeRef?: React.MutableRefObject<EditorBridge | null>;
  focusMode?: boolean;
  typewriterScroll?: boolean;
};

type SlashItem = {
  id: string;
  label: string;
  run: (ed: NonNullable<ReturnType<typeof useEditor>>) => void;
};

type WikiPopup = { q: string; from: number; to: number; top: number; left: number };

export function JournalEditor({
  spaceId,
  title,
  content,
  editable,
  onTitleChange,
  onDocChange,
  onBeforeNavigate,
  bridgeRef,
  focusMode,
}: Props) {
  const slashItems = useSlashItems();
  const fileRef = useRef<HTMLInputElement>(null);
  const wikiListRef = useRef<WikilinkSuggestionListRef>(null);
  const pendingSlashRef = useRef<SlashItem | null>(null);
  const [slash, setSlash] = useState<{ q: string; top: number; left: number } | null>(null);
  const [wiki, setWiki] = useState<WikiPopup | null>(null);
  const [wikiHits, setWikiHits] = useState<{ id: string; type: string; title: string; snippet: string }[]>([]);
  const [templates, setTemplates] = useState(DEFAULT_JOURNAL_TEMPLATES);

  useEffect(() => {
    void settingsRepo.get<typeof DEFAULT_JOURNAL_TEMPLATES>('journal.templates').then((t) => {
      if (t) setTemplates({ ...DEFAULT_JOURNAL_TEMPLATES, ...t });
    });
  }, []);

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        blockquote: { HTMLAttributes: { class: 'journal-blockquote' } },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TaskMarkdownInput,
      Link.configure({ openOnClick: false, autolink: true, linkOnPaste: true }),
      Highlight,
      Typography,
      Placeholder.configure({ placeholder: 'What matters today?' }),
      Markdown.configure({ html: false, transformPastedText: true, transformCopiedText: true }),
      WikilinkExtension,
      Callout,
      JournalImage,
    ],
    [],
  );

  const editor = useEditor({
    extensions,
    content: content ?? { type: 'doc', content: [{ type: 'paragraph' }] },
    editable,
    editorProps: {
      attributes: {
        class:
          'prose-journal min-h-[50vh] max-w-none outline-none focus:outline-none text-[0.95rem] leading-relaxed text-tx',
      },
      handleKeyDown: (_view, event) => {
        if (wiki && wikiListRef.current?.onKeyDown(event)) {
          event.preventDefault();
          return true;
        }
        return false;
      },
      handleDrop(view, event) {
        const files = event.dataTransfer?.files;
        if (!files?.length) return false;
        const file = files[0];
        if (!file?.type.startsWith('image/')) return false;
        event.preventDefault();
        void insertImageFile(view, file, event.clientX, event.clientY);
        return true;
      },
      handlePaste(view, event) {
        const items = event.clipboardData?.items;
        if (!items) return false;
        for (const item of items) {
          if (item.kind !== 'file') continue;
          const file = item.getAsFile();
          if (!file?.type.startsWith('image/')) continue;
          event.preventDefault();
          void insertImageFile(view, file);
          return true;
        }
        return false;
      },
    },
    onUpdate({ editor: ed, transaction }) {
      if (!transaction.docChanged) return;
      onDocChange(ed.getJSON());
      updateSlashMenu(ed);
      updateWikiMenu(ed);
    },
  });

  async function insertImageFile(
    view: NonNullable<ReturnType<typeof useEditor>>['view'],
    file: File,
    clientX?: number,
    clientY?: number,
  ) {
    if (!view) return;
    const asset = await assetsRepo.createFromBlob(file);
    const url = assetObjectUrl(asset.blob);
    const imgType = view.state.schema.nodes.journalImage;
    if (!imgType) return;
    let pos = view.state.selection.from;
    if (clientX != null && clientY != null) {
      const coords = view.posAtCoords({ left: clientX, top: clientY });
      if (coords) pos = coords.pos;
    }
    view.dispatch(
      view.state.tr.insert(pos, imgType.create({ assetId: asset.id, alt: file.name })),
    );
    const el = view.dom.querySelector(`img[data-asset-id="${asset.id}"]`) as HTMLImageElement | null;
    if (el) el.src = url;
  }

  function updateSlashMenu(ed: NonNullable<ReturnType<typeof useEditor>>) {
    const { from } = ed.state.selection;
    const $from = ed.state.doc.resolve(from);
    const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\n', '\ufffc');
    const slashIdx = textBefore.lastIndexOf('/');
    if (slashIdx === 0 || (slashIdx > 0 && /\s/.test(textBefore[slashIdx - 1]!))) {
      const q = textBefore.slice(slashIdx + 1);
      if (!q.includes(' ')) {
        const coords = ed.view.coordsAtPos(from);
        setSlash({ q, top: coords.bottom, left: coords.left });
        return;
      }
    }
    setSlash(null);
  }

  function updateWikiMenu(ed: NonNullable<ReturnType<typeof useEditor>>) {
    const { from } = ed.state.selection;
    const $from = ed.state.doc.resolve(from);
    const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\n', '\ufffc');
    const match = textBefore.match(/\[\[([^\]]*)$/);
    if (match) {
      const q = match[1] ?? '';
      const coords = ed.view.coordsAtPos(from);
      const fromPos = from - match[0].length;
      setWiki({ q, from: fromPos, to: from, top: coords.bottom, left: coords.left });
      void search(q, { spaceId, limit: 8 }).then((hits) =>
        setWikiHits(
          hits.map((h) => ({ id: h.id, type: h.type, title: h.title, snippet: h.snippet.slice(0, 80) })),
        ),
      );
    } else {
      setWiki(null);
      setWikiHits([]);
    }
  }

  useEffect(() => {
    if (!editor) return;
    const wikilink = editor.extensionManager.extensions.find((e) => e.name === 'wikilink');
    if (wikilink) {
      (wikilink.storage as { onNavigate?: (href: string) => Promise<void> }).onNavigate =
        onBeforeNavigate ?? (async () => {});
    }
  }, [editor, onBeforeNavigate]);

  useEffect(() => {
    if (!editor) return;
    editor.commands.setContent(content ?? { type: 'doc', content: [{ type: 'paragraph' }] }, {
      emitUpdate: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- remount via session key
  }, [editor]);

  useEffect(() => {
    editor?.setEditable(editable);
  }, [editable, editor]);

  const pickWiki = useCallback(
    async (pick: { id: string; type: string; title: string } | { create: string }) => {
      if (!editor || !wiki) return;
      let label: string;
      let attrs: Record<string, unknown>;
      if ('create' in pick) {
        const note = await notesRepo.create({
          spaceId,
          title: pick.create,
          content: null,
          tags: [],
          pinned: false,
        });
        label = note.title;
        attrs = { label, targetType: 'note', targetId: note.id };
      } else {
        label = pick.title;
        attrs = { label, targetType: pick.type, targetId: pick.id };
      }
      editor
        .chain()
        .focus()
        .deleteRange({ from: wiki.from, to: wiki.to })
        .insertContent({ type: 'wikilink', attrs })
        .run();
      setWiki(null);
    },
    [editor, wiki, spaceId],
  );

  const pickSlash = useCallback(
    (item: SlashItem) => {
      if (!editor) return;
      const { from } = editor.state.selection;
      const $from = editor.state.doc.resolve(from);
      const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\n', '\ufffc');
      const slashIdx = textBefore.lastIndexOf('/');
      if (slashIdx >= 0) {
        const lineStart = from - ($from.parentOffset - slashIdx);
        editor.chain().focus().deleteRange({ from: lineStart, to: from }).run();
      }
      if (item.id === 'image') {
        pendingSlashRef.current = null;
        fileRef.current?.click();
      } else {
        item.run(editor);
      }
      setSlash(null);
    },
    [editor],
  );

  useEffect(() => {
    if (!bridgeRef) return;
    bridgeRef.current = {
      forceSave: () => onDocChange(editor?.getJSON()),
      insertTemplate: (key) => {
        const tpl = templates[key]?.content ?? DEFAULT_JOURNAL_TEMPLATES[key].content;
        editor?.commands.setContent(structuredClone(tpl));
      },
    };
  }, [bridgeRef, editor, onDocChange, templates]);

  const filteredSlash = slashItems
    .concat(templateSlashItems(templates))
    .filter((it) => it.label.toLowerCase().includes((slash?.q ?? '').toLowerCase()));

  return (
    <article className={cn('flex min-h-0 min-w-0 flex-col', focusMode && 'w-full')}>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && editor?.view) void insertImageFile(editor.view, file);
          e.target.value = '';
        }}
      />
      <input
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        className="mb-2 w-full bg-transparent text-2xl font-semibold tracking-tight outline-none"
        placeholder="Entry title"
        spellCheck
      />
      <EditorContent editor={editor} className="min-h-0 flex-1" />

      {slash ? (
        <ul
          className="fixed z-50 max-h-64 w-56 overflow-auto rounded-lg border border-line bg-s2 py-1 text-sm shadow-lg"
          style={{ top: slash.top, left: slash.left }}
        >
          {filteredSlash.map((it) => (
            <li key={it.id}>
              <button
                type="button"
                className="w-full px-3 py-1.5 text-left hover:bg-s3"
                onClick={() => pickSlash(it)}
              >
                {it.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {wiki ? (
        <div className="fixed z-50" style={{ top: wiki.top, left: wiki.left }}>
          <WikilinkSuggestionList
            ref={wikiListRef}
            items={wikiHits}
            query={wiki.q}
            command={(pick) => {
              void pickWiki(pick);
            }}
          />
        </div>
      ) : null}
    </article>
  );
}

function templateSlashItems(
  templates: typeof DEFAULT_JOURNAL_TEMPLATES,
): SlashItem[] {
  return (['daily', 'weekly', 'gratitude'] as const).map((key) => ({
    id: `tpl-${key}`,
    label: `Template · ${templates[key]?.name ?? key}`,
    run: (ed) => ed.commands.setContent(structuredClone(templates[key]!.content)),
  }));
}

function useSlashItems(): SlashItem[] {
  return useMemo(
    () => [
      { id: 'h1', label: 'Heading 1', run: (ed) => ed.chain().focus().toggleHeading({ level: 1 }).run() },
      { id: 'h2', label: 'Heading 2', run: (ed) => ed.chain().focus().toggleHeading({ level: 2 }).run() },
      { id: 'h3', label: 'Heading 3', run: (ed) => ed.chain().focus().toggleHeading({ level: 3 }).run() },
      { id: 'bullet', label: 'Bullet list', run: (ed) => ed.chain().focus().toggleBulletList().run() },
      { id: 'ordered', label: 'Numbered list', run: (ed) => ed.chain().focus().toggleOrderedList().run() },
      { id: 'todo', label: 'Todo list', run: (ed) => ed.chain().focus().toggleTaskList().run() },
      {
        id: 'quote',
        label: 'Quote',
        run: (ed) =>
          ed
            .chain()
            .focus()
            .insertContent({
              type: 'blockquote',
              attrs: { class: 'journal-blockquote' },
              content: [{ type: 'paragraph' }],
            })
            .run(),
      },
      { id: 'divider', label: 'Divider', run: (ed) => ed.chain().focus().setHorizontalRule().run() },
      { id: 'code', label: 'Code block', run: (ed) => ed.chain().focus().toggleCodeBlock().run() },
      {
        id: 'callout',
        label: 'Callout',
        run: (ed) =>
          ed.chain().focus().insertContent({ type: 'callout', content: [{ type: 'paragraph' }] }).run(),
      },
      {
        id: 'date',
        label: 'Date',
        run: (ed) =>
          ed
            .chain()
            .focus()
            .insertContent(
              new Date().toLocaleDateString(undefined, {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              }),
            )
            .run(),
      },
      { id: 'image', label: 'Image', run: () => {} },
    ],
    [],
  );
}