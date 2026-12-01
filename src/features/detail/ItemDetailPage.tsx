import { Link, useParams } from 'react-router-dom';

export function ItemDetailPage({ kind }: { kind: 'entry' | 'note' | 'task' | 'project' }) {
  const { id } = useParams<{ id: string }>();
  const back =
    kind === 'entry'
      ? '/journal'
      : kind === 'note'
        ? '/notes'
        : kind === 'task'
          ? '/today'
          : '/projects';

  return (
    <div className="p-6">
      <Link to={back} className="text-sm text-tx-3 hover:text-tx">
        ← Back
      </Link>
      <h1 className="mt-4 text-xl font-semibold capitalize">{kind}</h1>
      <p className="mt-2 font-mono text-sm text-tx-3">{id}</p>
      <p className="mt-4 text-sm text-tx-2">Detail view is a stub — Phase 2 links search here.</p>
    </div>
  );
}