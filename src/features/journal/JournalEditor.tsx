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
import { AppIcon } from '@/components/ui/AppIcon';
import { cn } from '@/lib/cn';
import type { IconName } from '@/lib/icons';

import { Callout } from './tiptap/callout';
import { JournalImage } from './tiptap/journal-image';
import { TaskMarkdownInput } from './tiptap/task-markdown';
import { WikilinkExtension } from './tiptap/wikilink-extension';
import { WikilinkSuggestionList, type WikilinkSuggestionListRef } from './tiptap/wikilink-suggestion';
import {
  createWikilinkSuggestion,
  type WikilinkHit,
} from './tiptap/wikilink-suggestion-extension';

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
  wordMeta?: string;
  onFocusChange?: (focused: boolean) => void;
};

type SlashItem = {
  id: string;
  label: string;
  icon: IconName;
  run: (ed: NonNullable<ReturnType<typeof useEditor>>) => void;
};

type WikiPopup = { q: string; top: number; left: number; above: boolean };

export function JournalEditor({
  sessionKey,
  spaceId,
  title,
  content,
  editable,
  onTitleChange,
  onDocChange,
  onBeforeNavigate,
  bridgeRef,
  focusMode,
  wordMeta,
  onFocusChange,
}: Props) {
  const slashItems = useSlashItems();
  const fileRef = useRef<HTMLInputElement>(null);
  const wikiListRef = useRef<WikilinkSuggestionListRef>(null);
  const slashListRef = useRef<HTMLUListElement>(null);
  const pendingSlashRef = useRef<SlashItem | null>(null);
  const wikiRangeRef = useRef<{ from: number; to: number } | null>(null);
  const [slash, setSlash] = useState<{ q: string; top: number; left: number; above: boolean } | null>(
    null,
  );
  const [slashIndex, setSlashIndex] = useState(0);
  const [wiki, setWiki] = useState<WikiPopup | null>(null);
  const [wikiHits, setWikiHits] = useState<WikilinkHit[]>([]);
  const [templates, setTemplates] = useState(DEFAULT_JOURNAL_TEMPLATES);

  useEffect(() => {
    void settingsRepo.get<typeof DEFAULT_JOURNAL_TEMPLATES>('journal.templates').then((t) => {
      if (t) setTemplates({ ...DEFAULT_JOURNAL_TEMPLATES, ...t });
    });
  }, []);

  const wikiSuggestion = useMemo(
    () =>
      createWikilinkSuggestion({
        spaceId,
        onQuery: async (q) => {
          const hits = await search(q, { spaceId, limit: 12 });
          const seen = new Set<string>();
          return hits
            .filter((h) => {
              if (seen.has(h.id)) return false;
              seen.add(h.id);
              return true;
            })
            .slice(0, 8)
            .map((h) => ({
              id: h.id,
              type: h.type,
              title: h.title,
              snippet: h.snippet.slice(0, 80),
            }));
        },
        onPick: () => {},
        onStateChange: (st) => {
          wikiRangeRef.current = st.range;
          if (!st.active) {
            setWiki(null);
            setWikiHits([]);
            return;
          }
          setWikiHits(st.items);
          const view = editorRef.current?.view;
          if (!view || !st.range) return;
          const coords = view.coordsAtPos(st.range.to);
          const above = coords.bottom > window.innerHeight - 240;
          setWiki({
            q: st.query,
            top: above ? coords.top - 8 : coords.bottom,
            left: coords.left,
            above,
          });
        },
      }),
    [spaceId],
  );

  const editorRef = useRef<import('@tiptap/core').Editor | null>(null);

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
      wikiSuggestion,
      Callout,
      JournalImage,
    ],
    [wikiSuggestion],
  );

  const editor = useEditor({
    extensions,
    content: content ?? { type: 'doc', content: [{ type: 'paragraph' }] },
    editable,
    editorProps: {
      attributes: {
        class:
          'prose-journal min-h-[50vh] w-full max-w-[68ch] outline-none focus:outline-none text-tx',
      },
      handleKeyDown: (_view, event) => {
        if (slash) {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setSlashIndex((i) => i + 1);
            return true;
          }
          if (event.key === 'ArrowUp') {
            event.preventDefault();
            setSlashIndex((i) => Math.max(0, i - 1));
            return true;
          }
          if (event.key === 'Enter') {
            event.preventDefault();
            const list = filteredSlashRef.current;
            const item = list[Math.min(slashIndex, Math.max(0, list.length - 1))];
            if (item) pickSlashRef.current?.(item);
            return true;
          }
          if (event.key === 'Escape') {
            setSlash(null);
            return true;
          }
        }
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
    },
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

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
        const above = coords.bottom > window.innerHeight - 320;
        setSlashIndex(0);
        setSlash({
          q,
          top: above ? coords.top - 8 : coords.bottom,
          left: coords.left,
          above,
        });
        return;
      }
    }
    setSlash(null);
  }

  const filteredSlashRef = useRef<SlashItem[]>([]);
  const pickSlashRef = useRef<(item: SlashItem) => void>(() => {});

  useEffect(() => {
    if (!editor) return;
    const wikilink = editor.extensionManager.extensions.find((e) => e.name === 'wikilink');
    if (wikilink) {
      (wikilink.storage as { onNavigate?: (href: string) => Promise<void> }).onNavigate =
        onBeforeNavigate ?? (async () => {});
    }
  }, [editor, onBeforeNavigate]);

  useEffect(() => {
    editor?.setEditable(editable);
  }, [editable, editor]);

  useEffect(() => {
    if (!editor) return;
    const emptyDoc = { type: 'doc', content: [{ type: 'paragraph' }] };
    const next = (content ?? emptyDoc) as object;
    const current = editor.getJSON();
    if (JSON.stringify(current) !== JSON.stringify(next)) {
      editor.commands.setContent(structuredClone(next), { emitUpdate: false });
    }
  }, [editor, content, sessionKey]);

  useEffect(() => {
    const dom = editor?.view?.dom;
    if (!dom) return;
    const onFocus = () => onFocusChange?.(true);
    const onBlur = () => onFocusChange?.(false);
    dom.addEventListener('focusin', onFocus);
    dom.addEventListener('focusout', onBlur);
    return () => {
      dom.removeEventListener('focusin', onFocus);
      dom.removeEventListener('focusout', onBlur);
    };
  }, [editor, onFocusChange]);

  const pickWiki = useCallback(
    async (pick: { id: string; type: string; title: string } | { create: string }) => {
      if (!editor) return;
      if ('create' in pick) {
        const note = await notesRepo.create({
          spaceId,
          title: pick.create,
          content: null,
          tags: [],
          pinned: false,
        });
        const ext = editor.extensionManager.extensions.find((e) => e.name === 'wikilinkSuggestion');
        const storage = ext?.storage as { pick?: (item: WikilinkHit) => void } | undefined;
        storage?.pick?.({ id: note.id, type: 'note', title: note.title });
      } else {
        const ext = editor.extensionManager.extensions.find((e) => e.name === 'wikilinkSuggestion');
        const storage = ext?.storage as { pick?: (item: WikilinkHit) => void } | undefined;
        storage?.pick?.(pick);
      }
      setWiki(null);
    },
    [editor, spaceId],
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

  filteredSlashRef.current = filteredSlash;
  pickSlashRef.current = pickSlash;
  const activeSlash = Math.min(slashIndex, Math.max(0, filteredSlash.length - 1));

  useEffect(() => {
    if (!slash) return;
    const el = slashListRef.current?.querySelector(`[data-slash-idx="${activeSlash}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeSlash, slash]);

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
        className="mb-2 w-full max-w-[68ch] bg-transparent text-lg font-semibold tracking-tight outline-none"
        placeholder="Entry title"
        spellCheck
        onFocus={() => onFocusChange?.(true)}
        onBlur={() => onFocusChange?.(false)}
      />
      {wordMeta ? (
        <p className="text-meta mb-3 font-mono text-[0.68rem] tracking-wide text-tx-3">{wordMeta}</p>
      ) : null}
      <EditorContent editor={editor} className="min-h-0 flex-1" />

      {slash ? (
        <ul
          ref={slashListRef}
          className="fixed z-50 max-h-[320px] w-56 overflow-y-auto rounded-lg border border-line bg-s2 py-1 text-sm shadow-lg"
          style={{
            top: slash.above ? undefined : slash.top,
            bottom: slash.above ? window.innerHeight - slash.top : undefined,
            left: slash.left,
          }}
        >
          {filteredSlash.map((it, idx) => (
            <li key={it.id}>
              <button
                type="button"
                data-slash-idx={idx}
                className={cn(
                  'w-full px-3 py-1.5 text-left hover:bg-s3',
                  idx === activeSlash && 'bg-s3',
                )}
                onClick={() => pickSlash(it)}
              >
                <span className="flex items-center gap-2">
                  <AppIcon name={it.icon} size="dense" />
                  {it.label}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {wiki ? (
        <div
          className="fixed z-50"
          style={{
            top: wiki.above ? undefined : wiki.top,
            bottom: wiki.above ? window.innerHeight - wiki.top : undefined,
            left: wiki.left,
          }}
        >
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
    icon: 'FileText' as const,
    run: (ed) => ed.commands.setContent(structuredClone(templates[key]!.content)),
  }));
}

function useSlashItems(): SlashItem[] {
  return useMemo(
    () => [
      {
        id: 'h1',
        label: 'Heading 1',
        icon: 'FileText',
        run: (ed) => ed.chain().focus().toggleHeading({ level: 1 }).run(),
      },
      {
        id: 'h2',
        label: 'Heading 2',
        icon: 'FileText',
        run: (ed) => ed.chain().focus().toggleHeading({ level: 2 }).run(),
      },
      {
        id: 'h3',
        label: 'Heading 3',
        icon: 'FileText',
        run: (ed) => ed.chain().focus().toggleHeading({ level: 3 }).run(),
      },
      {
        id: 'bullet',
        label: 'Bullet list',
        icon: 'Circle',
        run: (ed) => ed.chain().focus().toggleBulletList().run(),
      },
      {
        id: 'ordered',
        label: 'Numbered list',
        icon: 'Circle',
        run: (ed) => ed.chain().focus().toggleOrderedList().run(),
      },
      {
        id: 'todo',
        label: 'Todo list',
        icon: 'Target',
        run: (ed) => ed.chain().focus().toggleTaskList().run(),
      },
      {
        id: 'quote',
        label: 'Quote',
        icon: 'BookOpen',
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
      {
        id: 'divider',
        label: 'Divider',
        icon: 'Circle',
        run: (ed) => ed.chain().focus().setHorizontalRule().run(),
      },
      {
        id: 'code',
        label: 'Code block',
        icon: 'FileText',
        run: (ed) => ed.chain().focus().toggleCodeBlock().run(),
      },
      {
        id: 'callout',
        label: 'Callout',
        icon: 'Sparkles',
        run: (ed) =>
          ed.chain().focus().insertContent({ type: 'callout', content: [{ type: 'paragraph' }] }).run(),
      },
      {
        id: 'date',
        label: 'Date',
        icon: 'Sun',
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
      { id: 'image', label: 'Image', icon: 'Circle', run: () => {} },
    ],
    [],
  );
}