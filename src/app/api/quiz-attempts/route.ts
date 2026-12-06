export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getAllQuizAttempts } from '@/lib/db';

export async function GET() {
  try {
    const attempts = await getAllQuizAttempts();
    return NextResponse.json(attempts);
  } catch (error) {
    console.error('Get quiz attempts error:', error);
    return NextResponse.json({ error: 'Failed to fetch attempts' }, { status: 500 });
  }
}

