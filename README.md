# StudyBuddy AI

AI-powered study companion that generates notes, flashcards, quizzes, and revision plans for any topic.

## Features

- **Smart Content Generation**: One Gemini API call creates comprehensive study materials
- **5 Study Modes**: Notes, Flashcards (flip animation), Quiz (with scoring), Revision Plan (spaced repetition), Summary
- **History & Persistence**: All topics saved to Supabase PostgreSQL
- **Quiz Tracking**: Attempts saved with scores and weak topic analysis
- **Zero Cost**: Free tier Supabase + Free tier Gemini API + Free tier Vercel

## Tech Stack

- **Framework**: Next.js 15 (App Router) + TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **AI**: Google Gemini 3.8 Flash (primary) + 3.5 Flash-Lite fallback (free tier)
- **Deployment**: Vercel

## Quick Start

### 1. Clone & Install

```bash
cd studybuddy-ai
npm install
```

### 2. Set Up Supabase

1. Create a free project at [supabase.com](https://supabase.com)
2. Go to Settings > API and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - Anon key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Go to SQL Editor and run the migration from `supabase-schema.sql`

### 3. Get Gemini API Key

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create an API key
3. Add to `.env.local` as `GEMINI_API_KEY`

### 4. Configure Environment

Copy `.env.local.example` to `.env.local` and fill in your keys:

```bash
cp .env.local.example .env.local
```

### 5. Run Locally

```bash
npm run dev
```

Open http://localhost:3000

### 6. Deploy to Vercel

1. Push to GitHub
2. Import in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── generate/route.ts      # Gemini content generation
│   │   ├── topics/route.ts        # List all topics
│   │   ├── topics/[id]/route.ts   # Get/Delete single topic
│   │   └── quiz-attempt/route.ts  # Save quiz results
│   ├── result/[id]/page.tsx       # Study material viewer (5 tabs)
│   ├── history/page.tsx           # Topic history
│   ├── dashboard/page.tsx         # Progress dashboard
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                   # Home form
├── lib/
│   ├── supabase.ts                # Supabase client
│   ├── gemini.ts                  # Gemini API wrapper
│   └── db.ts                      # Database operations
└── types/index.ts                 # TypeScript interfaces
```

## Database Schema

```sql
topics:
  - id (uuid)
  - topic (text)
  - level (text: Class 10/12/BCA/General)
  - exam_date (date, optional)
  - notes (text)
  - summary (jsonb)
  - flashcards (jsonb)
  - quiz (jsonb)
  - revision_plan (jsonb)
  - created_at (timestamp)

quiz_attempts:
  - id (uuid)
  - topic_id (uuid, FK)
  - score (integer)
  - total (integer)
  - weak_topics (jsonb)
  - created_at (timestamp)
```

## API: Generate Content

**POST** `/api/generate`
```json
{
  "topic": "Photosynthesis",
  "level": "Class 10",
  "examDate": "2024-12-31"  // optional
}
```

Returns:
```json
{
  "id": "uuid",
  "notes": "...",
  "summary": [...],
  "flashcards": [{ "front": "", "back": "" }],
  "quiz": [{ "question": "", "options": [], "answer": 0, "explanation": "" }],
  "revisionPlan": [{ "day": 1, "topics": [] }]
}
```

## Testing

Run the build to verify everything compiles:

```bash
npm run build
```

Test with topic: **"Photosynthesis Class 10"**

Expected output:
- 10 flashcards with front/back
- 10 quiz questions with 4 options each
- Score saves to database
- History persists after refresh

## Brick 2 Roadmap

- [ ] User authentication (Supabase Auth)
- [ ] Spaced repetition algorithm (SM-2)
- [ ] Progress dashboard with charts
- [ ] Export to PDF/Anki
- [ ] Dark mode
- [ ] Mobile PWA support
- [ ] Collaborative study groups
- [ ] Voice input for topics
- [ ] Image generation for diagrams
- [ ] Multi-language support

## License

MIT