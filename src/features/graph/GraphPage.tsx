import { Card } from '@/components/ui';

export function GraphPage() {
  return (
    <Card className="relative mx-0.5 h-full min-h-[50vh] overflow-hidden rounded-tile">
      <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
        <p className="text-sm uppercase tracking-widest text-tx-3">Graph view</p>
        <p className="mt-2 text-lg text-tx-2">
          Force-directed graph placeholder — matches mockup route only.
        </p>
      </div>
    </Card>
  );
}