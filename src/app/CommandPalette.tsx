import {
  FileText,
  FolderKanban,
  LayoutList,
  Pencil,
  Search,
  Settings,
} from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { useBackgroundStore } from '@/aurora/store';
import { Dialog } from '@/components/ui';
import { Kbd } from '@/components/ui/Kbd';
import { useUiStore } from '@/app/ui-store';
import { pathForHit, search, type SearchHit } from '@/data/search';

type PaletteAction = 'bgNextPreset';

const COMMANDS: Array<
  | { label: string; path: string; group: string }
  | { label: string; group: string; action: PaletteAction }
> = [
  { label: 'Go to Today', path: '/today', group: 'Navigate' },
  { label: 'Go to Journal', path: '/journal', group: 'Navigate' },
  { label: 'Go to Projects', path: '/projects', group: 'Navigate' },
  { label: 'Go to Notes', path: '/notes', group: 'Navigate' },
  { label: 'Go to Graph', path: '/graph', group: 'Navigate' },
  { label: 'Appearance settings', path: '/settings/appearance', group: 'Navigate' },
  { label: 'Data settings', path: '/settings/data', group: 'Navigate' },
  { label: 'Background: next preset', group: 'Appearance', action: 'bgNextPreset' },
];

type Row =
  | { kind: 'cmd'; label: string; group: string; path?: string; action?: PaletteAction }
  | { kind: 'hit'; hit: SearchHit };

const ICON = { size: 16, strokeWidth: 1.75 } as const;

function hitIcon(type: SearchHit['type']) {
  switch (type) {
    case 'entry':
      return <Pencil {...ICON} aria-hidden />;
    case 'note':
      return <FileText {...ICON} aria-hidden />;
    case 'task':
      return <LayoutList {...ICON} aria-hidden />;
    case 'project':
      return <FolderKanban {...ICON} aria-hidden />;
    default:
      return <Settings {...ICON} aria-hidden />;
  }
}

export function CommandPalette() {
  const open = useUiStore((s) => s.commandOpen);
  const setOpen = useUiStore((s) => s.setCommandOpen);
  const showToast = useUiStore((s) => s.showToast);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const cmdFiltered = COMMANDS.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()));
  const rows: Row[] = [
    ...hits.map((hit) => ({ kind: 'hit' as const, hit })),
    ...cmdFiltered.map((c) => ({ kind: 'cmd' as const, ...c })),
  ];

  useEffect(() => {
    if (open) {
      setQuery('');
      setHits([]);
      setSel(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setHits([]);
      return;
    }
    const t = window.setTimeout(() => {
      void search(query, { limit: 12 }).then(setHits);
    }, 80);
    return () => window.clearTimeout(t);
  }, [query, open]);

  const runRow = (row: Row) => {
    setOpen(false);
    if (row.kind === 'hit') {
      void navigate(pathForHit(row.hit));
      return;
    }
    if (row.action === 'bgNextPreset') {
      useBackgroundStore.getState().nextPreset();
      showToast('Background · next preset');
      return;
    }
    if (row.path) void navigate(row.path);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSel((i) => Math.min(i + 1, Math.max(0, rows.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSel((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && rows[sel]) {
      e.preventDefault();
      runRow(rows[sel]);
    }
  };

  return (
    <Dialog open={open} onClose={() => setOpen(false)} title="Command palette">
      <div className="border-b border-line">
        <div className="flex items-center gap-2 px-5">
          <Search className="size-4 text-tx-3" aria-hidden />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSel(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search notes, tasks, commands…"
            className="w-full border-0 bg-transparent py-4 text-lg text-tx outline-none"
            autoComplete="off"
          />
        </div>
      </div>
      <ul className="max-h-[50vh] overflow-auto p-2" role="listbox">
        {rows.length === 0 ? (
          <li className="px-3 py-4 text-tx-3">No matches</li>
        ) : (
          rows.map((row, i) => (
            <li
              key={
                row.kind === 'hit'
                  ? row.hit.id
                  : row.kind === 'cmd' && row.path
                    ? row.path + row.label
                    : row.label
              }
            >
              <button
                type="button"
                role="option"
                aria-selected={i === sel}
                className={
                  i === sel
                    ? 'flex w-full items-center gap-3 rounded-md bg-s3 px-3 py-2.5 text-left text-tx'
                    : 'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-tx-2 hover:bg-s2'
                }
                onClick={() => runRow(row)}
              >
                <span className="grid w-5 shrink-0 place-items-center text-tx-3">
                  {row.kind === 'hit' ? (
                    hitIcon(row.hit.type)
                  ) : (
                    <LayoutList size={16} strokeWidth={1.75} aria-hidden />
                  )}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {row.kind === 'hit' ? row.hit.title : row.label}
                </span>
                <span className="ml-auto max-w-[40%] truncate font-mono text-[0.68rem] text-tx-3">
                  {row.kind === 'hit' ? row.hit.snippet : row.group}
                </span>
              </button>
            </li>
          ))
        )}
      </ul>
      <div className="flex gap-4 border-t border-line px-5 py-2.5 text-[0.7rem] text-tx-3">
        <span>
          <Kbd>↑</Kbd> <Kbd>↓</Kbd>
        </span>
        <span>
          <Kbd>↵</Kbd> open
        </span>
        <span className="ml-auto">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </span>
      </div>
    </Dialog>
  );
}