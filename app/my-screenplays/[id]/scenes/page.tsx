import Link from 'next/link';
import { Button } from '@/components/ui/button';
import ScenesView from '@/components/scenes-view';

export const dynamic = 'force-dynamic';

interface Props {
  params: { id: string };
}

export default function ScenesPage({ params }: Props) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="container mx-auto p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Scenes</h1>
            <p className="text-gray-600 mt-2">
              Detailed breakdown of all scenes in the screenplay.
            </p>
          </div>
          <Link href="/my-screenplays">
            <Button variant="outline">← Back to My Screenplays</Button>
          </Link>
        </div>
        <ScenesView screenplayId={params.id} />
      </div>
    </div>
  );
}
