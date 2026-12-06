import { getSupabase } from './supabase';
import { Topic, QuizAttempt, TopicData } from '@/types';

export async function saveTopic(topicData: TopicData & { topic: string; level: string; exam_date: string | null }) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('topics')
    .insert({
      topic: topicData.topic,
      level: topicData.level,
      exam_date: topicData.exam_date,
      notes: topicData.notes,
      summary: topicData.summary,
      flashcards: topicData.flashcards,
      quiz: topicData.quiz,
      revision_plan: topicData.revisionPlan,
    })
    .select()
    .single();

  if (error) throw error;
  return data as Topic;
}

export async function getTopics() {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('topics')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data as Topic[];
}

export async function getTopic(id: string) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('topics')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data as Topic;
}

export async function deleteTopic(id: string) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase not configured');
  const { error } = await supabase
    .from('topics')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function getAllQuizAttempts() {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data as QuizAttempt[];
}
export async function saveQuizAttempt(attempt: Omit<QuizAttempt, 'id' | 'created_at'>) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('quiz_attempts')
    .insert(attempt)
    .select()
    .single();

  if (error) throw error;
  return data as QuizAttempt;
}

export async function getQuizAttempts(topicId: string) {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('*')
    .eq('topic_id', topicId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data as QuizAttempt[];
}
