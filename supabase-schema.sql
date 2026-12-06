-- StudyBuddy AI Database Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Topics table
create table if not exists topics (
  id uuid primary key default uuid_generate_v4(),
  topic text not null,
  level text not null,
  exam_date date,
  notes text not null,
  summary jsonb not null default '[]'::jsonb,
  flashcards jsonb not null default '[]'::jsonb,
  quiz jsonb not null default '[]'::jsonb,
  revision_plan jsonb not null default '[]'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Quiz attempts table
create table if not exists quiz_attempts (
  id uuid primary key default uuid_generate_v4(),
  topic_id uuid not null references topics(id) on delete cascade,
  score integer not null,
  total integer not null,
  weak_topics jsonb not null default '[]'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Indexes for better query performance
create index if not exists idx_topics_created_at on topics(created_at desc);
create index if not exists idx_quiz_attempts_topic_id on quiz_attempts(topic_id);
create index if not exists idx_quiz_attempts_created_at on quiz_attempts(created_at desc);

-- Row Level Security (optional - enable if needed)
-- alter table topics enable row level security;
-- alter table quiz_attempts enable row level security;

-- For public access (no auth), you can create policies like:
-- create policy "Public read access" on topics for select using (true);
-- create policy "Public insert access" on topics for insert with check (true);
-- create policy "Public delete access" on topics for delete using (true);
-- create policy "Public read access" on quiz_attempts for select using (true);
-- create policy "Public insert access" on quiz_attempts for insert with check (true);