export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { generateStudyContent } from '@/lib/gemini';
import { saveTopic, getTopics } from '@/lib/db';

const ALLOWED_LEVELS = ['Class 10', 'Class 12', 'BCA', 'General'];
const MAX_TOPIC_LEN = 100;
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60 * 60 * 1000; // 1 hour

// Simple in-memory per-IP rate limiter.
const rateMap = new Map<string, { count: number; reset: number }>();

function getClientIp(request: NextRequest): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'unknown';
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.reset) {
    rateMap.set(ip, { count: 1, reset: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

function normalizeTopic(topic: string): string {
  return topic.trim().toLowerCase().replace(/\s+/g, ' ');
}

function computeDaysUntilExam(examDate?: string): number {
  if (!examDate) return 30;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exam = new Date(examDate);
  exam.setHours(0, 0, 0, 0);
  const diff = Math.round((exam.getTime() - today.getTime()) / 86400000);
  // Never plan past the exam; if the exam is today/past, keep a single day.
  return diff >= 1 ? diff : 1;
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: 'Too many requests, try again in a few minutes' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const regenerate = body?.regenerate === true;
    const rawTopic = typeof body?.topic === 'string' ? body.topic : '';
    const level = typeof body?.level === 'string' ? body.level : '';
    const examDate = typeof body?.examDate === 'string' && body.examDate ? body.examDate : undefined;

    // Input safety: topic length cap + trim.
    const topic = rawTopic.trim().slice(0, MAX_TOPIC_LEN);

    if (!topic || !level) {
      return NextResponse.json({ error: 'Topic and level are required' }, { status: 400 });
    }

    // Whitelist level.
    if (!ALLOWED_LEVELS.includes(level)) {
      return NextResponse.json({ error: 'Invalid level' }, { status: 400 });
    }

    // Dedup: reuse a topic generated in the last 24h with the same normalised
    // topic + level, unless the user explicitly asked to regenerate.
    if (!regenerate) {
      const norm = normalizeTopic(topic);
      const since = Date.now() - 24 * 60 * 60 * 1000;
      try {
        const recent = await getTopics();
        const existing = recent.find(
          (t) =>
            normalizeTopic(t.topic) === norm &&
            t.level === level &&
            new Date(t.created_at).getTime() >= since
        );
        if (existing) {
          return NextResponse.json({ id: existing.id, cached: true });
        }
      } catch (e) {
        // If the dedup lookup fails, fall through and generate normally.
        console.error('Dedup lookup failed:', (e as Error)?.message);
      }
    }

    const daysUntilExam = computeDaysUntilExam(examDate);
    const content = await generateStudyContent(topic, level, daysUntilExam);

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