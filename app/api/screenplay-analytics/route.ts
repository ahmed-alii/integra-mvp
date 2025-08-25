import { NextResponse } from 'next/server';
import { getScreenplayAnalytics } from '@/lib/screenplay-service';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { error: 'Screenplay ID is required' },
        { status: 400 }
      );
    }
    
    const analytics = await getScreenplayAnalytics(id);
    
    if (!analytics) {
      return NextResponse.json(
        { error: 'Analytics not found for this screenplay' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(analytics);
  } catch (error) {
    console.error('Error fetching screenplay analytics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch screenplay analytics' },
      { status: 500 }
    );
  }
}
