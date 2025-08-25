
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import ScreenplayParser from '@/components/screenplay-parser';

// Force dynamic rendering for this page
export const dynamic = 'force-dynamic';

export default function Page() {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="container mx-auto p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Screenplay Parser</h1>
            <p className="text-gray-600 mt-2">
              Parse and analyze screenplay scripts to extract scenes, characters, locations, and dialogue.
            </p>
          </div>
          <Link href="/my-screenplays">
            <Button variant="outline">📚 My Screenplays</Button>
          </Link>
        </div>
        <ScreenplayParser />
      </div>
    </div>
  )
}
