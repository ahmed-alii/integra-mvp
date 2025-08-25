import { NextResponse } from 'next/server';
import { getAllScreenplayImports, getScreenplayWithDetails } from '@/lib/screenplay-service';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (id) {
      // Get specific screenplay with full details
      console.log('Fetching screenplay with ID:', id);
      
      try {
        const screenplay = await getScreenplayWithDetails(id);
        console.log('Found screenplay:', screenplay ? 'Yes' : 'No');
        
        if (!screenplay) {
          return NextResponse.json(
            { error: 'Screenplay not found. Make sure MongoDB is running and data has been saved.' },
            { status: 404 }
          );
        }
        
        console.log('Screenplay scenes count:', screenplay.scenes?.length || 0);
        return NextResponse.json(screenplay);
      } catch (dbError) {
        console.error('Database error:', dbError);
        return NextResponse.json(
          { error: 'Database connection failed. Please ensure MongoDB is running.' },
          { status: 500 }
        );
      }
    } else {
      // Get all screenplay imports with summary data
      try {
        const imports = await getAllScreenplayImports();
        return NextResponse.json(imports);
      } catch (dbError) {
        console.error('Database error:', dbError);
        return NextResponse.json(
          { error: 'Database connection failed. Please ensure MongoDB is running.' },
          { status: 500 }
        );
      }
    }
  } catch (error) {
    console.error('Error fetching screenplay imports:', error);
    return NextResponse.json(
      { error: 'Failed to fetch screenplay imports' },
      { status: 500 }
    );
  }
}
