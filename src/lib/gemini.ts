const PRIMARY_MODEL = 'gemini-3.8-flash';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

async function callGemini(model: string, prompt: string, timeoutMs: number): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: 'application/json',
    },
  };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini ${res.status}: ${errText}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini returned empty response');
  return text;
}

function stripFences(text: string): string {
  return text.replace(/```json/gi, '').replace(/```/g, '').trim();
}

function validate(obj: any): boolean {
  return (
    obj &&
    typeof obj.notes === 'string' &&
    Array.isArray(obj.summary) && obj.summary.length === 5 &&
    Array.isArray(obj.flashcards) && obj.flashcards.length === 10 &&
    Array.isArray(obj.quiz) && obj.quiz.length === 10 &&
    obj.quiz.every((q: any) => Array.isArray(q.options) && q.options.length === 4) &&
    Array.isArray(obj.revisionPlan || obj.revision_plan)
  );
}

function finalize(obj: any, daysUntilExam: number) {
  // normalize revisionPlan key
  if (!obj.revisionPlan && obj.revision_plan) obj.revisionPlan = obj.revision_plan;
  if (!obj.revision_plan && obj.revisionPlan) obj.revision_plan = obj.revisionPlan;

  // filter out any revision day that falls after the exam
  const plan: any[] = Array.isArray(obj.revisionPlan) ? obj.revisionPlan : [];
  const filtered = plan.filter((d) => Number(d?.day) <= daysUntilExam);
  obj.revisionPlan = filtered;
  obj.revision_plan = filtered;
  return obj;
}

function parseContent(text: string): any | null {
  try {
    const parsed = JSON.parse(stripFences(text));
    return validate(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function generateStudyContent(topic: string, level: string, daysUntilExam: number) {
  const examContext = `The exam is in ${daysUntilExam} day(s) from today. The revision plan MUST contain ONLY days whose day number is <= ${daysUntilExam}. The last revision day MUST be <= ${daysUntilExam} (never after the exam date). Use spaced repetition days (1, 3, 7, 14, 21, 30) but include ONLY those <= ${daysUntilExam}.`;

  const basePrompt = `You are a friendly teacher. For topic "${topic}", level "${level}", return STRICT JSON only (no markdown, no extra text):

{
  "notes": "string with headings + bullets + examples",
  "summary": ["5 bullet point strings"],
  "flashcards": [{"front": "string", "back": "string"}],
  "quiz": [{"question": "string", "options": ["string","string","string","string"], "answer": 0, "explanation": "string"}],
  "revision_plan": [{"day": 1, "topics": ["string"]}]
}

${examContext}

Requirements:
- notes: comprehensive with headings (###), bullet points, and practical examples
- summary: exactly 5 concise points
- flashcards: exactly 10 cards with front/back
- quiz: exactly 10 questions, 4 options each, answer is index 0-3, with explanation
- revision_plan: array of objects with day number and topics array, spaced repetition, no day after ${daysUntilExam}`;

  const strictPrompt = basePrompt + '\n\nRETURN ONLY VALID JSON, no markdown, no code fences, no extra text.';

  // Primary is gemini-3.8-flash, but it is very slow on the free tier (~75s for
  // even a trivial prompt). We give it a short soft window, then fall through to
  // the fast gemini-3.5-flash-lite so a normal run stays well under 30s. A 404 on
  // the primary also falls through immediately. One attempt per model (no retries).
  const attempts = [
    { model: PRIMARY_MODEL, timeoutMs: 15000 },
    { model: FALLBACK_MODEL, timeoutMs: 25000 },
  ];

  let lastError: Error | null = null;

  for (const attempt of attempts) {
    try {
      const text = await callGemini(attempt.model, strictPrompt, attempt.timeoutMs);
      const parsed = parseContent(text);
      if (parsed) {
        console.log(`[gemini] served by ${attempt.model}`);
        return finalize(parsed, daysUntilExam);
      }
      lastError = new Error('Gemini returned invalid JSON shape');
      console.error(`[gemini] ${attempt.model} returned invalid JSON shape`);
    } catch (e: any) {
      console.error(`[gemini] ${attempt.model} error:`, e?.message);
      lastError = e;
      // fall through to the next model on any failure (404, timeout, network)
    }
  }

  throw lastError || new Error('Failed to generate content');
}