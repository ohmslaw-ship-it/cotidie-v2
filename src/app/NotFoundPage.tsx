import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-tx-2">
      <h2 className="text-xl font-semibold text-tx">Page not found</h2>
      <Link to="/today" className="text-link underline">
        Back to Today
      </Link>
    </div>
  );
}