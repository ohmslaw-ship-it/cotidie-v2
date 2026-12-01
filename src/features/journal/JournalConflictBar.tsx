type Props = {
  onLoadRemote: () => void;
  onKeepMine: () => void;
};

export function JournalConflictBar({ onLoadRemote, onKeepMine }: Props) {
  return (
    <div
      role="status"
      className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-tx"
    >
      <span>Newer version from another tab.</span>
      <button
        type="button"
        className="rounded-md bg-s2 px-2 py-1 text-xs hover:bg-s3"
        onClick={onLoadRemote}
      >
        Load
      </button>
      <button type="button" className="text-xs text-accent hover:underline" onClick={onKeepMine}>
        Keep mine
      </button>
    </div>
  );
}