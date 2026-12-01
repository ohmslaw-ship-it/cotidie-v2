import { Card } from '@/components/ui';

export function JournalPage() {
  return (
    <Card className="mx-0.5 h-full overflow-auto p-8">
      <p className="mb-2 text-xs uppercase tracking-widest text-tx-3">Journal</p>
      <h2 className="mb-4 text-3xl font-semibold tracking-tight">Placeholder journal</h2>
      <p className="max-w-prose text-base leading-relaxed text-tx-2">
        Split editor, backlinks and daily notes arrive in Phase 2. This route exists so
        navigation and the shell match the mockup.
      </p>
    </Card>
  );
}