import { Link, useNavigate } from 'react-router-dom';

import { cn } from '@/lib/cn';
import type { TipTapNode } from '@/data/tiptap-doc';

function Walk({
  nodes,
  className,
}: {
  nodes?: TipTapNode[];
  className?: string;
}) {
  const navigate = useNavigate();
  if (!nodes?.length) return null;
  return (
    <>
      {nodes.map((n, i) => (
        <RenderNode key={i} node={n} navigate={navigate} className={className} />
      ))}
    </>
  );
}

function RenderNode({
  node,
  navigate,
  className,
}: {
  node: TipTapNode;
  navigate: ReturnType<typeof useNavigate>;
  className?: string;
}) {
  if (node.type === 'text') {
    return <>{node.text}</>;
  }
  if (node.type === 'wikilink') {
    const label = String(node.attrs?.label ?? '');
    const targetType = node.attrs?.targetType as string | null;
    const targetId = node.attrs?.targetId as string | null;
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
    if (href) {
      return (
        <Link to={href} className="wikilink-pill text-accent underline decoration-accent-m">
          {label}
        </Link>
      );
    }
    return (
      <button
        type="button"
        className="wikilink-pill text-accent underline decoration-accent-m"
        onClick={() => navigate(`/notes?new=${encodeURIComponent(label)}`)}
      >
        {label}
      </button>
    );
  }
  if (node.type === 'paragraph') {
    return (
      <p className={cn('mb-2', className)}>
        <Walk nodes={node.content} />
      </p>
    );
  }
  if (node.type === 'heading') {
    const level = Number(node.attrs?.level ?? 2);
    const Tag = (`h${Math.min(3, Math.max(1, level))}` as 'h1' | 'h2' | 'h3');
    return (
      <Tag className="mb-1 mt-2 text-sm font-semibold text-tx">
        <Walk nodes={node.content} />
      </Tag>
    );
  }
  if (node.type === 'blockquote') {
    return (
      <blockquote className="mb-2 border-l-2 border-accent pl-3 text-tx-2">
        <Walk nodes={node.content} />
      </blockquote>
    );
  }
  if (node.type === 'bulletList') {
    return (
      <ul className="mb-2 list-disc pl-5">
        {node.content?.map((li, i) => (
          <li key={i} className="mb-0.5">
            <Walk nodes={li.content?.[0]?.content} />
          </li>
        ))}
      </ul>
    );
  }
  if (node.type === 'orderedList') {
    return (
      <ol className="mb-2 list-decimal pl-5">
        {node.content?.map((li, i) => (
          <li key={i} className="mb-0.5">
            <Walk nodes={li.content?.[0]?.content} />
          </li>
        ))}
      </ol>
    );
  }
  if (node.type === 'taskList') {
    return (
      <ul className="mb-2 space-y-1">
        {node.content?.map((it, i) => {
          const checked = Boolean(it.attrs?.checked);
          return (
            <li key={i} className={cn('todo flex gap-2', checked && 'text-tx-3 line-through')}>
              <span
                className={cn(
                  'mt-1 size-4 shrink-0 rounded border border-tx-3',
                  checked && 'border-accent bg-accent',
                )}
                aria-hidden
              />
              <span>
                <Walk nodes={it.content?.[0]?.content} />
              </span>
            </li>
          );
        })}
      </ul>
    );
  }
  if (node.type === 'horizontalRule') {
    return <hr className="my-4 border-line" />;
  }
  if (node.type === 'codeBlock') {
    return (
      <pre className="mb-2 overflow-x-auto rounded-md bg-s2 p-3 font-mono text-xs">
        <Walk nodes={node.content} />
      </pre>
    );
  }
  return <Walk nodes={node.content} />;
}

export function TipTapPreview({
  content,
  className,
  clamp,
}: {
  content: unknown;
  className?: string;
  clamp?: boolean;
}) {
  if (!content || typeof content !== 'object') return null;
  const doc = content as TipTapNode;
  const wrap = clamp
    ? 'line-clamp-6 overflow-hidden [mask-image:linear-gradient(#000_85%,transparent)]'
    : '';
  return (
    <div className={cn('text-tile-body leading-relaxed text-tx break-words', wrap, className)}>
      <Walk nodes={doc.content} />
    </div>
  );
}