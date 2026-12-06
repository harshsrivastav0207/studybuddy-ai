const MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3-flash-preview'];

async function callGemini(model: string, prompt: string, strict: boolean): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: 'application/json',
    },
  };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);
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
    Array.isArray(obj.summary) &&
    Array.isArray(obj.flashcards) && obj.flashcards.length === 10 &&
    Array.isArray(obj.quiz) && obj.quiz.length === 10 &&
    obj.quiz.every((q: any) => Array.isArray(q.options) && q.options.length === 4) &&
    Array.isArray(obj.revisionPlan || obj.revision_plan)
  );
}

export async function generateStudyContent(topic: string, level: string, examDate?: string) {
  const examDateContext = examDate
    ? `The exam is on ${examDate}. Create a spaced repetition revision plan (Day 1, 3, 7, 14, 21, 30) until the exam date.`
    : 'No exam date provided. Create a general spaced repetition revision plan (Day 1, 3, 7, 14, 21, 30).';

  const basePrompt = `You are a friendly teacher. For topic "${topic}", level "${level}", return STRICT JSON only (no markdown, no extra text):

{
  "notes": "string with headings + bullets + examples",
  "summary": ["5 bullet point strings"],
  "flashcards": [{"front": "string", "back": "string"}],
  "quiz": [{"question": "string", "options": ["string","string","string","string"], "answer": 0, "explanation": "string"}],
  "revision_plan": [{"day": 1, "topics": ["string"]}]
}

${examDateContext}

Requirements:
- notes: comprehensive with headings (###), bullet points, and practical examples
- summary: exactly 5 concise points
- flashcards: exactly 10 cards with front/back
- quiz: exactly 10 questions, 4 options each, answer is index 0-3, with explanation
- revision_plan: array of objects with day number and topics array, spaced repetition`;

  const strictPrompt = basePrompt + '\n\nRETURN ONLY VALID JSON, no markdown, no code fences, no extra text.';

  const models = MODELS;
  let lastError: Error | null = null;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const prompt = attempt === 0 ? basePrompt : strictPrompt;
        const text = await callGemini(model, prompt, attempt === 1);
        const cleaned = stripFences(text);
        const parsed = JSON.parse(cleaned);
        if (validate(parsed)) {
          // normalize revisionPlan key
          if (!parsed.revisionPlan && parsed.revision_plan) parsed.revisionPlan = parsed.revision_plan;
          if (!parsed.revision_plan && parsed.revisionPlan) parsed.revision_plan = parsed.revisionPlan;
          return parsed;
        }
        lastError = new Error('Gemini returned invalid JSON shape');
      } catch (e: any) {
        console.error('Gemini error:', e?.message);
        lastError = e;
        // if 404, break to fallback model
        if (e?.message?.includes('404')) break;
      }
    }
    // if not 404 maybe still try fallback? only on 404
  }

  throw lastError || new Error('Failed to generate content');
}
