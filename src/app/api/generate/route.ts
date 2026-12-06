export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { generateStudyContent } from '@/lib/gemini';
import { saveTopic } from '@/lib/db';
import { TopicData } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const { topic, level, examDate } = await request.json();

    if (!topic || !level) {
      return NextResponse.json({ error: 'Topic and level are required' }, { status: 400 });
    }

    const content = await generateStudyContent(topic, level, examDate);

    const saved = await saveTopic({
      topic,
      level,
      exam_date: examDate || null,
      ...content,
    });

    return NextResponse.json({ id: saved.id, ...content });
  } catch (error: any) {
    console.error('Generate error:', error);
    const message = error?.message || 'Failed to generate content';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
