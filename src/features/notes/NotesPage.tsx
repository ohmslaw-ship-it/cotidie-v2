import { Card } from '@/components/ui';

export function NotesPage() {
  return (
    <Card className="mx-0.5 flex h-full flex-col gap-4 overflow-auto p-8">
      <h2 className="text-2xl font-semibold tracking-tight">Notes</h2>
      <p className="text-tx-2">Object list and editor placeholders — Phase 2.</p>
    </Card>
  );
}