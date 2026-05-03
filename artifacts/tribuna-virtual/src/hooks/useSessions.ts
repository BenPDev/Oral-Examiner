import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './useAuth';

export interface SessionRecord {
  id: string;
  subject: string;
  difficulty: string;
  questions_count: number;
  status: string;
  created_at: string;
  completed_at: string | null;
  final_score: number | null;
}

async function fetchSessions(token: string): Promise<SessionRecord[]> {
  const res = await fetch('/api/sessions', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Falha ao carregar sessões');
  const data = await res.json();
  return Array.isArray(data) ? data : [];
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

export function useInvalidateSessions() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  return () => queryClient.invalidateQueries({ queryKey: ['sessions', session?.user?.id] });
}
