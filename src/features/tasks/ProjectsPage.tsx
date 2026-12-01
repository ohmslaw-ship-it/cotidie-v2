import { Card } from '@/components/ui';

const PROJECTS = [
  'Job hunt',
  'Portfolio v3',
  'Cotidie v2',
  'Body',
  'Reading list',
  'Interview prep',
];

export function ProjectsPage() {
  return (
    <div className="grid h-full gap-[calc(0.6rem*var(--d))] p-0.5 md:grid-cols-3 md:grid-rows-2">
      {PROJECTS.map((name) => (
        <Card key={name} className="flex min-h-[12rem] flex-col">
          <b className="text-lg font-semibold tracking-tight">{name}</b>
          <small className="mt-1 text-xs text-tx-3">Placeholder project tile</small>
          <p className="mt-4 text-sm text-tx-2">Kanban and board views ship in a later phase.</p>
        </Card>
      ))}
    </div>
  );
}