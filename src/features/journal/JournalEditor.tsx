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
import { DEFAULT_JOURNAL_TEMPLATES } from '@/features/journal/journal-prompts';
import { cn } from '@/lib/cn';

import { Callout } from './tiptap/callout';
import { JournalImage } from './tiptap/journal-image';
import { WikilinkExtension } from './tiptap/wikilink-extension';

export type EditorBridge = {
  forceSave: () => void;
  insertTemplate: (key: keyof typeof DEFAULT_JOURNAL_TEMPLATES) => void;
};

type Props = {
  spaceId: string;
  title: string;
  content: unknown;
  editable: boolean;
  onTitleChange: (title: string) => void;
  onDocChange: (json: unknown) => void;
  onFirstKeystroke?: () => void;
  bridgeRef?: React.MutableRefObject<EditorBridge | null>;
  focusMode?: boolean;
  typewriterScroll?: boolean;
};

type SlashItem = {
  id: string;
  label: string;
  run: (ed: NonNullable<ReturnType<typeof useEditor>>) => void;
};

function useSlashItems(): SlashItem[] {
  return useMemo(
    () => [
      {
        id: 'h1',
        label: 'Heading 1',
        run: (ed) => ed.chain().focus().toggleHeading({ level: 1 }).run(),
      },
      {
        id: 'h2',
        label: 'Heading 2',
        run: (ed) => ed.chain().focus().toggleHeading({ level: 2 }).run(),
      },
      { id: 'bullet', label: 'Bullet list', run: (ed) => ed.chain().focus().toggleBulletList().run() },
      { id: 'ordered', label: 'Numbered list', run: (ed) => ed.chain().focus().toggleOrderedList().run() },
      { id: 'todo', label: 'Todo list', run: (ed) => ed.chain().focus().toggleTaskList().run() },
      { id: 'quote', label: 'Quote', run: (ed) => ed.chain().focus().toggleBlockquote().run() },
      { id: 'divider', label: 'Divider', run: (ed) => ed.chain().focus().setHorizontalRule().run() },
      { id: 'code', label: 'Code block', run: (ed) => ed.chain().focus().toggleCodeBlock().run() },
      {
        id: 'callout',
        label: 'Callout',
        run: (ed) => ed.chain().focus().insertContent({ type: 'callout', content: [{ type: 'paragraph' }] }).run(),
      },
      {
        id: 'date',
        label: 'Date',
        run: (ed) =>
          ed
            .chain()
            .focus()
            .insertContent(new Date().toLocaleDateString(undefined, { dateStyle: 'medium' }))
            .run(),
      },
      {
        id: 'daily',
        label: 'Template · Daily',
        run: (ed) => ed.commands.setContent(structuredClone(DEFAULT_JOURNAL_TEMPLATES.daily.content)),
      },
      {
        id: 'weekly',
        label: 'Template · Weekly review',
        run: (ed) => ed.commands.setContent(structuredClone(DEFAULT_JOURNAL_TEMPLATES.weekly.content)),
      },
      {
        id: 'gratitude',
        label: 'Template · Gratitude',
        run: (ed) => ed.commands.setContent(structuredClone(DEFAULT_JOURNAL_TEMPLATES.gratitude.content)),
      },
    ],
    [],
  );
}

export function JournalEditor({
  spaceId,
  title,
  content,
  editable,
  onTitleChange,
  onDocChange,
  onFirstKeystroke,
  bridgeRef,
  focusMode,
  typewriterScroll,
}: Props) {
  const firstKey = useRef(false);
  const slashItems = useSlashItems();
  const [slash, setSlash] = useState<{ q: string; top: number; left: number } | null>(null);
  const [wiki, setWiki] = useState<{ q: string; from: number; top: number; left: number } | null>(null);
  const [wikiHits, setWikiHits] = useState<{ id: string; type: string; title: string }[]>([]);

  const extensions = useMemo(
    () => [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      TaskList,
      TaskItem.configure({ nested: true }),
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
      handleDrop(view, event) {
        const files = event.dataTransfer?.files;
        if (!files?.length) return false;
        const file = files[0];
        if (!file?.type.startsWith('image/')) return false;
        event.preventDefault();
        void (async () => {
          const asset = await assetsRepo.createFromBlob(file);
          const url = assetObjectUrl(asset.blob);
          const imgType = view.state.schema.nodes.journalImage;
          if (!imgType) return;
          const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
          if (!coords) return;
          view.dispatch(
            view.state.tr.insert(
              coords.pos,
              imgType.create({ assetId: asset.id, alt: file.name }),
            ),
          );
          const el = view.dom.querySelector(`img[data-asset-id="${asset.id}"]`) as HTMLImageElement | null;
          if (el) el.src = url;
        })();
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
          void (async () => {
            const asset = await assetsRepo.createFromBlob(file);
            const url = assetObjectUrl(asset.blob);
            const imgType = view.state.schema.nodes.journalImage;
            if (!imgType) return;
            const { from } = view.state.selection;
            view.dispatch(
              view.state.tr.insert(from, imgType.create({ assetId: asset.id, alt: file.name })),
            );
            const el = view.dom.querySelector(`img[data-asset-id="${asset.id}"]`) as HTMLImageElement | null;
            if (el) el.src = url;
          })();
          return true;
        }
        return false;
      },
    },
    onUpdate({ editor: ed }) {
      if (!firstKey.current) {
        firstKey.current = true;
        onFirstKeystroke?.();
      }
      onDocChange(ed.getJSON());
      const { from } = ed.state.selection;
      const $from = ed.state.doc.resolve(from);
      const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\n', '\ufffc');
      if (textBefore.endsWith('/') && textBefore.length === 1) {
        const coords = ed.view.coordsAtPos(from);
        setSlash({ q: '', top: coords.bottom, left: coords.left });
      } else if (slash && textBefore.startsWith('/')) {
        setSlash((s) => (s ? { ...s, q: textBefore.slice(1) } : null));
      } else {
        setSlash(null);
      }
      const wikiMatch = textBefore.match(/\[\[([^\]]*)$/);
      if (wikiMatch) {
        const coords = ed.view.coordsAtPos(from);
        const q = wikiMatch[1] ?? '';
        setWiki({ q, from: from - wikiMatch[0].length, top: coords.bottom, left: coords.left });
        void search(q, { spaceId, limit: 8 }).then((hits) =>
          setWikiHits(hits.map((h) => ({ id: h.id, type: h.type, title: h.title }))),
        );
      } else {
        setWiki(null);
        setWikiHits([]);
      }
    },
  });

  useEffect(() => {
    if (!editor) return;
    const current = JSON.stringify(editor.getJSON());
    const next = JSON.stringify(content ?? { type: 'doc', content: [] });
    if (current !== next) {
      editor.commands.setContent(content ?? { type: 'doc', content: [{ type: 'paragraph' }] }, {
        emitUpdate: false,
      });
    }
  }, [content, editor]);

  useEffect(() => {
    editor?.setEditable(editable);
  }, [editable, editor]);

  useEffect(() => {
    if (!editor || !typewriterScroll) return;
    const onSel = () => {
      const { from } = editor.state.selection;
      const coords = editor.view.coordsAtPos(from);
      const mid = window.innerHeight / 2;
      if (coords.top > mid + 40 || coords.top < mid - 120) {
        window.scrollBy({ top: coords.top - mid, behavior: 'smooth' });
      }
    };
    editor.on('selectionUpdate', onSel);
    return () => {
      editor.off('selectionUpdate', onSel);
    };
  }, [editor, typewriterScroll]);

  useEffect(() => {
    if (!editor?.view?.dom) return;
    const root = editor.view.dom;
    const load = async () => {
      const imgs = root.querySelectorAll('img[data-asset-id]');
      for (const el of imgs) {
        const id = el.getAttribute('data-asset-id');
        if (!id || (el as HTMLImageElement).src) continue;
        const asset = await assetsRepo.get(id);
        if (asset) (el as HTMLImageElement).src = assetObjectUrl(asset.blob);
      }
    };
    void load();
    const obs = new MutationObserver(() => void load());
    obs.observe(root, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, [editor]);

  const pickSlash = useCallback(
    (item: SlashItem) => {
      if (!editor) return;
      const { from } = editor.state.selection;
      const $from = editor.state.doc.resolve(from);
      const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\n', '\ufffc');
      const start = from - textBefore.length;
      editor.chain().focus().deleteRange({ from: start, to: from }).run();
      item.run(editor);
      setSlash(null);
    },
    [editor],
  );

  const pickWiki = useCallback(
    (hit: { id: string; type: string; title: string } | null, createLabel?: string) => {
      if (!editor || !wiki) return;
      const label = hit?.title ?? createLabel ?? wiki.q;
      const node = editor.schema.nodes.wikilink;
      if (!node) return;
      const attrs = hit
        ? { label, targetType: hit.type, targetId: hit.id }
        : { label, targetType: null, targetId: null };
      editor
        .chain()
        .focus()
        .deleteRange({ from: wiki.from, to: editor.state.selection.from })
        .insertContent({ type: 'wikilink', attrs })
        .run();
      setWiki(null);
    },
    [editor, wiki],
  );

  useEffect(() => {
    if (!bridgeRef) return;
    bridgeRef.current = {
      forceSave: () => onDocChange(editor?.getJSON()),
      insertTemplate: (key) => {
        editor?.commands.setContent(structuredClone(DEFAULT_JOURNAL_TEMPLATES[key].content));
      },
    };
  }, [bridgeRef, editor, onDocChange]);

  const filteredSlash = slashItems.filter((it) =>
    it.label.toLowerCase().includes((slash?.q ?? '').toLowerCase()),
  );

  return (
    <article
      className={cn(
        'flex min-h-0 min-w-0 flex-col',
        focusMode && 'mx-auto w-full max-w-[42rem] px-4',
      )}
    >
      <input
        value={title}
        onChange={(e) => {
          if (!firstKey.current) {
            firstKey.current = true;
            onFirstKeystroke?.();
          }
          onTitleChange(e.target.value);
        }}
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
        <ul
          className="fixed z-50 max-h-64 w-64 overflow-auto rounded-lg border border-line bg-s2 py-1 text-sm shadow-lg"
          style={{ top: wiki.top, left: wiki.left }}
        >
          {wikiHits.map((h) => (
            <li key={`${h.type}-${h.id}`}>
              <button type="button" className="w-full px-3 py-1.5 text-left hover:bg-s3" onClick={() => pickWiki(h)}>
                <span className="text-tx-3 text-xs uppercase">{h.type}</span> {h.title}
              </button>
            </li>
          ))}
          {wiki.q.trim() ? (
            <li>
              <button
                type="button"
                className="w-full px-3 py-1.5 text-left text-accent hover:bg-s3"
                onClick={() => pickWiki(null, wiki.q.trim())}
              >
                Create note &ldquo;{wiki.q.trim()}&rdquo;
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </article>
  );
}