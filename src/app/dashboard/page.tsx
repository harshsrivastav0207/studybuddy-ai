'use client';

import { useEffect, useState } from 'react';

export default function DashboardPage() {
  const [topics, setTopics] = useState<any[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/topics').then((r) => r.json()),
      fetch('/api/quiz-attempts').then((r) => r.json()),
    ])
      .then(([t, a]) => {
        setTopics(Array.isArray(t) ? t : []);
        setAttempts(Array.isArray(a) ? a : []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  const totalTopics = topics.length;
  const totalQuizzes = attempts.length;
  const avgScore = totalQuizzes
    ? (attempts.reduce((s, a) => s + (a.score / a.total) * 100, 0) / totalQuizzes).toFixed(1)
    : 0;

  const bestByTopic = topics.map((t) => {
    const ta = attempts.filter((a) => a.topic_id === t.id);
    const best = ta.length ? Math.max(...ta.map((a) => (a.score / a.total) * 100)) : null;
    return { id: t.id, topic: t.topic, best };
  });

  const weak = attempts
    .flatMap((a) => (a.weak_topics || []).map((w: string) => ({ topic_id: a.topic_id, w })))
    .reduce((acc: Record<string, number>, x) => {
      acc[x.w] = (acc[x.w] || 0) + 1;
      return acc;
    }, {});

  const weakList = Object.entries(weak)
    .sort((a, b) => (b[1] as number) - (a[1] as number))
    .map(([w, c]) => ({ w, c }));

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <a href="/" className="text-xl font-bold text-primary-600">StudyBuddy AI</a>
            <span className="text-gray-400">/</span>
            <span className="text-gray-600">Dashboard</span>
          </div>
          <div className="flex gap-4 text-sm">
            <a href="/history" className="text-primary-600 hover:text-primary-700">History</a>
            <a href="/" className="text-primary-600 hover:text-primary-700">New Topic</a>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <p className="text-sm text-gray-500">Total topics generated</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{totalTopics}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-6">
            <p className="text-sm text-gray-500">Total quizzes taken</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{totalQuizzes}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-6">
            <p className="text-sm text-gray-500">Average quiz score</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{totalQuizzes ? `${avgScore}%` : '—'}</p>
          </div>
        </div>

        {totalQuizzes === 0 && (
          <div className="bg-white rounded-xl shadow-sm p-6 text-center text-gray-500">
            No quiz attempts yet — take a quiz to see your progress
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Best score per topic</h2>
          {bestByTopic.length === 0 ? (
            <p className="text-gray-500">No topics yet</p>
          ) : (
            <ul className="space-y-2">
              {bestByTopic.map((b) => (
                <li key={b.id} className="flex justify-between text-sm">
                  <span className="text-gray-700">{b.topic}</span>
                  <span className="font-medium text-gray-900">{b.best === null ? '—' : `${b.best.toFixed(0)}%`}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Weak topics</h2>
          {weakList.length === 0 ? (
            <p className="text-gray-500">No weak topics yet</p>
          ) : (
            <ul className="space-y-2">
              {weakList.map((w, i) => (
                <li key={i} className="flex justify-between text-sm">
                  <span className="text-gray-700">{w.w}</span>
                  <span className="text-red-600 font-medium">{w.c} miss{w.c > 1 ? 'es' : ''}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}
