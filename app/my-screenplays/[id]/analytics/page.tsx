import Link from 'next/link';
import { Button } from '@/components/ui/button';
import AnalyticsView from '@/components/analytics-view';

export const dynamic = 'force-dynamic';

interface Props {
  params: { id: string };
}

export default function AnalyticsPage({ params }: Props) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="container mx-auto p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Analytics</h1>
            <p className="text-gray-600 mt-2">
              Advanced analysis and insights for your screenplay.
            </p>
          </div>
          <Link href="/my-screenplays">
            <Button variant="outline">← Back to My Screenplays</Button>
          </Link>
        </div>
        <AnalyticsView screenplayId={params.id} />
      </div>
    </div>
  );
}
