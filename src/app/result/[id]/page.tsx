'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Topic } from '@/types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const TABS = [
  { id: 'notes', label: 'Notes', icon: '📝' },
  { id: 'flashcards', label: 'Flashcards', icon: '🃏' },
  { id: 'quiz', label: 'Quiz', icon: '❓' },
  { id: 'revision', label: 'Revision Plan', icon: '📅' },
  { id: 'summary', label: 'Summary', icon: '📋' },
];

export default function ResultPage() {
  const params = useParams();
  const id = params.id as string;
  const [topic, setTopic] = useState<Topic | null>(null);
  const [activeTab, setActiveTab] = useState('notes');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [savingAttempt, setSavingAttempt] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [flippedCards, setFlippedCards] = useState<Set<number>>(new Set());

  useEffect(() => {
    fetchTopic();
  }, [id]);

  const fetchTopic = async () => {
    try {
      const res = await fetch(`/api/topics/${id}`);
      if (!res.ok) throw new Error('Failed to fetch topic');
      const data = await res.json();
      setTopic(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  const handleQuizAnswer = (questionIndex: number, answerIndex: number) => {
    if (quizSubmitted) return;
    setQuizAnswers((prev) => ({ ...prev, [questionIndex]: answerIndex }));
  };

  const handleQuizSubmit = async () => {
    if (!topic) return;
    let score = 0;
    topic.quiz.forEach((q, i) => {
      if (quizAnswers[i] === q.answer) score++;
    });
    setQuizScore(score);
    setQuizSubmitted(true);
    setSaveError('');

    try {
      setSavingAttempt(true);
      const weakTopics = topic.quiz
        .filter((q, i) => quizAnswers[i] !== q.answer)
        .map((q) => q.question.slice(0, 50));
      const res = await fetch('/api/quiz-attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic_id: id,
          score,
          total: topic.quiz.length,
          weak_topics: weakTopics,
        }),
      });
      if (!res.ok) throw new Error('Save failed');
    } catch (err) {
      console.error('Failed to save attempt:', err);
      setSaveError('Score could not be saved, please try again');
    } finally {
      setSavingAttempt(false);
    }
  };

  const handleQuizRetry = () => {
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
  };

  const toggleFlashcard = (index: number) => {
    setFlippedCards((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const revisionDate = (day: number): string => {
    const base = topic ? new Date(topic.created_at) : new Date();
    base.setDate(base.getDate() + day);
    return base.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  if (error || !topic) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8">
          <p className="text-red-600">{error || 'Topic not found'}</p>
          <a href="/" className="mt-4 text-primary-600 hover:underline">Go Home</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <a href="/" className="text-xl font-bold text-primary-600">StudyBuddy AI</a>
            <span className="text-gray-400">/</span>
            <span className="text-gray-600 truncate max-w-xs">{topic.topic} ({topic.level})</span>
          </div>
          <a href="/history" className="text-sm text-primary-600 hover:text-primary-700">History</a>
          <a href="/dashboard" className="text-sm text-primary-600 hover:text-primary-700">Dashboard</a>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">{topic.topic}</h1>
          <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
            <span className="px-2 py-1 bg-primary-100 text-primary-700 rounded-full">{topic.level}</span>
            {topic.exam_date && (
              <span>Exam: {new Date(topic.exam_date).toLocaleDateString()}</span>
            )}
            <span>Created: {new Date(topic.created_at).toLocaleDateString()}</span>
          </div>
        </div>

        <nav className="flex gap-1 mb-6 border-b border-gray-200 overflow-x-auto" role="tablist">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap flex-shrink-0 ${
                activeTab === tab.id ? 'tab-active' : 'tab-inactive'
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </nav>

        <div role="tabpanel" className="bg-white rounded-xl shadow-sm p-6">
          {activeTab === 'notes' && (
            <div className="max-w-none text-gray-800 leading-relaxed prose prose-sm max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{topic.notes}</ReactMarkdown>
            </div>
          )}

          {activeTab === 'flashcards' && (
            <div className="space-y-4">
              {topic.flashcards.map((card, index) => (
                <div
                  key={index}
                  className={`flashcard perspective-1000 h-64 cursor-pointer ${
                    flippedCards.has(index) ? 'flipped' : ''
                  }`}
                  onClick={() => toggleFlashcard(index)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && toggleFlashcard(index)}
                >
                  <div className="flashcard-inner relative w-full h-full">
                    <div className="flashcard-front bg-primary-50 border border-primary-200 rounded-xl">
                      <p className="text-center text-gray-800 w-full max-h-full overflow-y-auto">{card.front}</p>
                      <div className="absolute bottom-2 right-2 text-xs text-primary-500">Click to flip</div>
                    </div>
                    <div className="flashcard-back bg-primary-600 border border-primary-700 rounded-xl text-white">
                      <p className="text-center w-full max-h-full overflow-y-auto">{card.back}</p>
                    </div>
                  </div>
                </div>
              ))}
              <p className="text-center text-gray-500 text-sm">Click cards to flip</p>
            </div>
          )}

          {activeTab === 'quiz' && (
            <div className="space-y-6">
              {!quizSubmitted ? (
                <>
                  {topic.quiz.map((q, i) => (
                    <div key={i} className="p-4 border border-gray-200 rounded-lg">
                      <p className="font-medium text-gray-900 mb-3">Q{i + 1}. {q.question}</p>
                      <div className="space-y-2">
                        {q.options.map((opt, optIndex) => (
                          <label
                            key={optIndex}
                            className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                              quizAnswers[i] === optIndex
                                ? 'border-primary-500 bg-primary-50'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`q${i}`}
                              value={optIndex}
                              checked={quizAnswers[i] === optIndex}
                              onChange={() => handleQuizAnswer(i, optIndex)}
                              className="w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500"
                            />
                            <span className="text-gray-700">{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={handleQuizSubmit}
                    disabled={Object.keys(quizAnswers).length < topic.quiz.length}
                    className="w-full py-3 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Submit Quiz
                  </button>
                </>
              ) : (
                <>
                  <div className="text-center py-8">
                    <div className="text-6xl font-bold text-primary-600">{quizScore}/{topic.quiz.length}</div>
                    <div className="text-xl text-gray-500 mt-2">
                      {(quizScore / topic.quiz.length * 100).toFixed(0)}%
                    </div>
                    <p className="mt-4 text-gray-600">
                      {quizScore === topic.quiz.length
                        ? 'Perfect! 🎉'
                        : quizScore >= topic.quiz.length * 0.7
                        ? 'Good job!'
                        : 'Keep practicing!'}
                    </p>
                  </div>
                  {saveError && (
                    <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm text-center">
                      {saveError}
                    </div>
                  )}
                  <div className="space-y-4">
                    {topic.quiz.map((q, i) => {
                      const userAnswer = quizAnswers[i];
                      const isCorrect = userAnswer === q.answer;
                      return (
                        <div
                          key={i}
                          className={`p-4 rounded-lg ${
                            isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                          }`}
                        >
                          <p className="font-medium text-gray-900 mb-2">Q{i + 1}. {q.question}</p>
                          <div className="space-y-1 text-sm">
                            <p className={isCorrect ? 'text-green-700' : 'text-red-700'}>
                              Your answer: {q.options[userAnswer]} {isCorrect ? '✓' : '✗'}
                            </p>
                            {!isCorrect && (
                              <p className="text-green-700">Correct: {q.options[q.answer]} ✓</p>
                            )}
                            <p className="text-gray-600 mt-1">{q.explanation}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    onClick={handleQuizRetry}
                    className="w-full py-3 border-2 border-primary-600 text-primary-600 font-medium rounded-lg hover:bg-primary-50 transition-colors"
                  >
                    Retry Quiz
                  </button>
                </>
              )}
            </div>
          )}

          {activeTab === 'revision' && (
            <div className="space-y-4">
              {topic.revision_plan.map((day) => (
                <div key={day.day} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <h3 className="font-semibold text-gray-900 mb-2">
                    Day {day.day} <span className="text-gray-500 font-normal">— {revisionDate(day.day)}</span>
                  </h3>
                  <ul className="space-y-1">
                    {day.topics.map((t, i) => (
                      <li key={i} className="text-gray-700 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-primary-500 rounded-full" />
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'summary' && (
            <div className="space-y-3">
              {topic.summary.map((point, i) => (
                <div key={i} className="flex gap-3 p-4 bg-gray-50 rounded-lg">
                  <span className="w-8 h-8 flex items-center justify-center bg-primary-100 text-primary-700 rounded-full font-medium text-sm">
                    {i + 1}
                  </span>
                  <p className="text-gray-700 mt-1"><ReactMarkdown remarkPlugins={[remarkGfm]}>{point}</ReactMarkdown></p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}