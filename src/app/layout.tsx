import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'StudyBuddy AI - Your Smart Study Companion',
  description: 'Generate notes, flashcards, quizzes, and revision plans with AI',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">{children}</body>
    </html>
  );
}