import ScreenplayList from '@/components/screenplay-list';

// Force dynamic rendering for this page
export const dynamic = 'force-dynamic';

export default function MyScreenplaysPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="container mx-auto p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">My Screenplays</h1>
          <p className="text-gray-600 mt-2">
            View and analyze all your imported screenplay files.
          </p>
        </div>
        <ScreenplayList />
      </div>
    </div>
  );
}
