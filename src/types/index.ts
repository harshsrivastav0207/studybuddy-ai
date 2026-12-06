export interface Flashcard {
  front: string;
  back: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface RevisionPlanDay {
  day: number;
  topics: string[];
}

export interface TopicData {
  notes: string;
  summary: string[];
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
  revisionPlan: RevisionPlanDay[];
}

export interface Topic {
  id: string;
  topic: string;
  level: string;
  exam_date: string | null;
  notes: string;
  summary: string[];
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
  revision_plan: RevisionPlanDay[];
  created_at: string;
}

export interface QuizAttempt {
  id: string;
  topic_id: string;
  score: number;
  total: number;
  weak_topics: string[];
  created_at: string;
}