import Link from 'next/link';
import { Button } from '@/components/ui/button';
import LocationsView from '@/components/locations-view';

export const dynamic = 'force-dynamic';

interface Props {
  params: { id: string };
}

export default function LocationsPage({ params }: Props) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="container mx-auto p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Locations</h1>
            <p className="text-gray-600 mt-2">
              All filming locations and their usage throughout the screenplay.
            </p>
          </div>
          <Link href="/my-screenplays">
            <Button variant="outline">← Back to My Screenplays</Button>
          </Link>
        </div>
        <LocationsView screenplayId={params.id} />
      </div>
    </div>
  );
}
