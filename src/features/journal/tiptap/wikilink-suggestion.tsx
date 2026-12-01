import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';

import { cn } from '@/lib/cn';

export type WikilinkPick = {
  id: string;
  type: string;
  title: string;
  snippet?: string;
};

export type WikilinkSuggestionListProps = {
  items: WikilinkPick[];
  query: string;
  command: (item: WikilinkPick | { create: string }) => void;
};

export type WikilinkSuggestionListRef = {
  onKeyDown: (event: KeyboardEvent) => boolean;
};

export const WikilinkSuggestionList = forwardRef<
  WikilinkSuggestionListRef,
  WikilinkSuggestionListProps
>(function WikilinkSuggestionList({ items, query, command }, ref) {
  const [selected, setSelected] = useState(0);
  const showCreate = query.trim().length > 0;
  const total = items.length + (showCreate ? 1 : 0);

  useEffect(() => setSelected(0), [query, items.length]);

  useImperativeHandle(ref, () => ({
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === 'ArrowUp') {
        setSelected((s) => (s + total - 1) % total);
        return true;
      }
      if (event.key === 'ArrowDown') {
        setSelected((s) => (s + 1) % total);
        return true;
      }
      if (event.key === 'Enter') {
        if (selected < items.length) command(items[selected]!);
        else if (showCreate) command({ create: query.trim() });
        return true;
      }
      if (event.key === 'Escape') return true;
      return false;
    },
  }));

  if (!items.length && !showCreate) return null;

  return (
    <ul className="max-h-64 w-72 overflow-auto rounded-lg border border-line bg-s2 py-1 text-sm shadow-lg">
      {items.map((item, i) => (
        <li key={`${item.type}-${item.id}`}>
          <button
            type="button"
            className={cn(
              'w-full px-3 py-1.5 text-left hover:bg-s3',
              selected === i && 'bg-s3',
            )}
            onClick={() => command(item)}
          >
            <span className="mr-2 text-xs uppercase text-tx-3">{item.type}</span>
            <span className="font-medium">{item.title}</span>
            {item.snippet ? (
              <span className="mt-0.5 block truncate text-xs text-tx-3">{item.snippet}</span>
            ) : null}
          </button>
        </li>
      ))}
      {showCreate ? (
        <li>
          <button
            type="button"
            className={cn(
              'w-full px-3 py-1.5 text-left text-accent hover:bg-s3',
              selected === items.length && 'bg-s3',
            )}
            onClick={() => command({ create: query.trim() })}
          >
            Create note &ldquo;{query.trim()}&rdquo;
          </button>
        </li>
      ) : null}
    </ul>
  );
});