import { NodeViewWrapper } from '@tiptap/react';
import type { NodeViewProps } from '@tiptap/react';
import { useNavigate } from 'react-router-dom';

import { cn } from '@/lib/cn';

export function WikilinkNodeView({ node, extension, selected }: NodeViewProps) {
  const navigate = useNavigate();
  const label = String(node.attrs.label ?? '');
  const targetType = node.attrs.targetType as string | null;
  const targetId = node.attrs.targetId as string | null;

  const href =
    targetType === 'note' && targetId
      ? `/notes/${targetId}`
      : targetType === 'task' && targetId
        ? `/tasks/${targetId}`
        : targetType === 'project' && targetId
          ? `/projects/${targetId}`
          : targetType === 'entry' && targetId
            ? `/journal/e/${targetId}`
            : null;

  return (
    <NodeViewWrapper as="span" className="inline">
      <button
        type="button"
        contentEditable={false}
        className={cn(
          'wikilink-pill cursor-pointer text-accent underline decoration-accent-m',
          selected && 'ring-1 ring-accent',
        )}
        onClick={() => {
          const onNavigate = (
            extension.storage as { onNavigate?: (href: string) => Promise<void> }
          ).onNavigate;
          if (!href) return;
          void (async () => {
            await onNavigate?.(href);
            void navigate(href);
          })();
        }}
      >
        {label}
      </button>
    </NodeViewWrapper>
  );
}