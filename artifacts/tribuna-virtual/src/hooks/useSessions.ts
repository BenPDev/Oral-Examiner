import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './useAuth';

export interface SessionRecord {
  id: string;
  subject: string;
  discipline: string | null;
  difficulty: string;
  questions_count: number;
  status: string;
  created_at: string;
  completed_at: string | null;
  final_score: number | null;
}

export interface Evaluation {
  final_score: number;
  overall_feedback: string;
  insights: { type: 'strength' | 'weakness' | 'critical_omission'; text: string }[];
  turns_analysis: {
    turn_number: number;
    question_text: string;
    score: number;
    feedback: string;
    key_points_hit: string[];
    key_points_missed: string[];
  }[];
}

async function fetchSessions(token: string): Promise<SessionRecord[]> {
  const res = await fetch('/api/sessions', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Falha ao carregar sessões');
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

async function fetchEvaluation(sessionId: string, token: string): Promise<Evaluation | null> {
  const res = await fetch(`/api/sessions/${sessionId}/evaluation`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Erro ${res.status}`);
  return res.json();
}

export function useSessions() {
  const { session } = useAuth();
  return useQuery<SessionRecord[]>({
    queryKey: ['sessions', session?.user?.id],
    queryFn: () => fetchSessions(session!.access_token),
    enabled: !!session,
    staleTime: 30_000,
    gcTime: 5 * 60_000,
  });
}

export function useEvaluation(sessionId: string | undefined) {
  const { session } = useAuth();
  return useQuery<Evaluation | null>({
    queryKey: ['evaluation', sessionId],
    queryFn: () => fetchEvaluation(sessionId!, session!.access_token),
    enabled: !!session && !!sessionId,
    staleTime: Infinity,   // evaluations never change once stored
    gcTime: 60 * 60_000,  // keep in memory for 1 hour
    retry: false,
  });
}

export function usePrefetchEvaluation() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  return (sessionId: string) => {
    if (!session) return;
    queryClient.prefetchQuery({
      queryKey: ['evaluation', sessionId],
      queryFn: () => fetchEvaluation(sessionId, session.access_token),
      staleTime: Infinity,
    });
  };
}

export function useInvalidateSessions() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  return () => queryClient.invalidateQueries({ queryKey: ['sessions', session?.user?.id] });
}
