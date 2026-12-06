export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { saveQuizAttempt } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { topic_id, score, total, weak_topics } = await request.json();

    if (!topic_id || typeof score !== 'number' || typeof total !== 'number') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const attempt = await saveQuizAttempt({
      topic_id,
      score,
      total,
      weak_topics: weak_topics || [],
    });

    return NextResponse.json(attempt);
  } catch (error) {
    console.error('Save quiz attempt error:', error);
    return NextResponse.json({ error: 'Failed to save attempt' }, { status: 500 });
  }
}
