import Link from 'next/link';
import { Button } from '@/components/ui/button';
import ProductionView from '@/components/production-view';

export const dynamic = 'force-dynamic';

interface Props {
  params: { id: string };
}

export default function ProductionPage({ params }: Props) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="container mx-auto p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Production Breakdown</h1>
            <p className="text-gray-600 mt-2">
              Props, costumes, makeup, vehicles, and all production elements needed for filming.
            </p>
          </div>
          <Link href="/my-screenplays">
            <Button variant="outline">← Back to My Screenplays</Button>
          </Link>
        </div>
        <ProductionView screenplayId={params.id} />
      </div>
    </div>
  );
}
