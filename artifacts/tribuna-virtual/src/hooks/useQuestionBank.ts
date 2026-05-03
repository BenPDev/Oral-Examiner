import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './useAuth';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Discipline {
  slug: string;
  label: string;
  description: string | null;
  icon: string;
  sort_order: number;
  question_count: number;
}

export interface QuestionBankItem {
  id: string;
  discipline: string;
  topic: string;
  question_text: string;
  reference_answer?: string;
  keywords: string[];
  source: string | null;
  source_banca: string | null;
  source_year: number | null;
  active: boolean;
  created_at: string;
  // Attached by /next endpoint
  progress?: UserQuestionProgress | null;
}

export interface UserQuestionProgress {
  id: string;
  user_id: string;
  question_id: string;
  bucket: 1 | 2 | 3;
  status: 'wrong' | 'improving' | 'correct';
  last_score: number | null;
  attempts: number;
  next_review_at: string | null;
  last_reviewed_at: string | null;
}

export interface DisciplineProgress {
  discipline: string;
  total_available: number;
  total_seen: number;
  total_correct: number;
  total_improving: number;
  total_wrong: number;
  avg_score: number | null;
  total_attempts: number;
  last_activity_at: string | null;
}

export interface NextQuestionsResult {
  questions: QuestionBankItem[];
  total_available: number;
  total_unseen: number;
  discipline: string;
}

// ─── Fetchers ─────────────────────────────────────────────────────────────────

async function fetchDisciplines(): Promise<Discipline[]> {
  const res = await fetch('/api/disciplines');
  if (!res.ok) throw new Error('Falha ao carregar matérias');
  return res.json();
}

async function fetchQuestionBank(
  token: string,
  params: { discipline?: string; topic?: string; source_banca?: string; active?: boolean; limit?: number; offset?: number },
): Promise<{ questions: QuestionBankItem[]; total: number }> {
  const q = new URLSearchParams();
  if (params.discipline)   q.set('discipline',   params.discipline);
  if (params.topic)        q.set('topic',        params.topic);
  if (params.source_banca) q.set('source_banca', params.source_banca);
  if (params.active === false) q.set('active', 'false');
  if (params.limit  != null) q.set('limit',  String(params.limit));
  if (params.offset != null) q.set('offset', String(params.offset));
  const res = await fetch(`/api/question-bank?${q}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Falha ao carregar questões');
  return res.json();
}

async function fetchNextQuestions(
  token: string,
  discipline: string,
  count: number,
): Promise<NextQuestionsResult> {
  const q = new URLSearchParams({ discipline, count: String(count) });
  const res = await fetch(`/api/question-bank/next?${q}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Falha ao carregar próximas questões');
  return res.json();
}

async function fetchProgress(token: string): Promise<DisciplineProgress[]> {
  const res = await fetch('/api/question-bank/progress', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Falha ao carregar progresso');
  return res.json();
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

/** Lista todas as matérias com contagem de questões disponíveis. Não requer auth. */
export function useDisciplines() {
  return useQuery<Discipline[]>({
    queryKey: ['disciplines'],
    queryFn: fetchDisciplines,
    staleTime: 5 * 60_000,
    gcTime:   30 * 60_000,
  });
}

/** Lista questões do banco com filtros opcionais. */
export function useQuestionBankList(params: {
  discipline?: string;
  topic?: string;
  source_banca?: string;
  active?: boolean;
  limit?: number;
  offset?: number;
} = {}) {
  const { session } = useAuth();
  return useQuery<{ questions: QuestionBankItem[]; total: number }>({
    queryKey: ['question-bank', 'list', params],
    queryFn:  () => fetchQuestionBank(session!.access_token, params),
    enabled:  !!session,
    staleTime: 2 * 60_000,
    gcTime:   10 * 60_000,
  });
}

/** Busca N questões para a próxima sessão usando Leitner (priorizando unseen, vencidas por balde). */
export function useNextQuestions(discipline: string | null, count = 5) {
  const { session } = useAuth();
  return useQuery<NextQuestionsResult>({
    queryKey: ['question-bank', 'next', discipline, count, session?.user?.id],
    queryFn:  () => fetchNextQuestions(session!.access_token, discipline!, count),
    enabled:  !!session && !!discipline,
    staleTime: 0,  // sempre busca fresh — seleção depende de tempo (next_review_at)
    gcTime:   5 * 60_000,
  });
}

/** Progresso do usuário agregado por matéria. Alimenta o dashboard de analytics. */
export function useDisciplineProgress() {
  const { session } = useAuth();
  return useQuery<DisciplineProgress[]>({
    queryKey: ['question-bank', 'progress', session?.user?.id],
    queryFn:  () => fetchProgress(session!.access_token),
    enabled:  !!session,
    staleTime: 60_000,
    gcTime:   10 * 60_000,
  });
}

// ─── Mutations ────────────────────────────────────────────────────────────────

/** Registra ou atualiza o progresso em uma questão após o usuário responder. */
export function useRecordProgress() {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ questionId, score }: { questionId: string; score: number }) => {
      const res = await fetch(`/api/question-bank/${questionId}/progress`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session!.access_token}`,
        },
        body: JSON.stringify({ score }),
      });
      if (!res.ok) throw new Error('Falha ao registrar progresso');
      return res.json() as Promise<UserQuestionProgress & { next_review_at: string; days_until_review: number }>;
    },
    onSuccess: () => {
      // Invalida progresso e next-questions para refletir o novo estado Leitner
      queryClient.invalidateQueries({ queryKey: ['question-bank', 'progress'] });
      queryClient.invalidateQueries({ queryKey: ['question-bank', 'next'] });
    },
  });
}

/** Adiciona uma nova questão ao banco curado. */
export function useCreateQuestion() {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      discipline: string;
      topic: string;
      question_text: string;
      reference_answer: string;
      keywords?: string[];
      source?: string;
      source_banca?: string;
      source_year?: number;
    }) => {
      const res = await fetch('/api/question-bank', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session!.access_token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? 'Falha ao criar questão');
      }
      return res.json() as Promise<QuestionBankItem>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['question-bank', 'list'] });
      queryClient.invalidateQueries({ queryKey: ['disciplines'] });
    },
  });
}

/** Atualiza campos de uma questão existente. */
export function useUpdateQuestion() {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<QuestionBankItem> & { id: string }) => {
      const res = await fetch(`/api/question-bank/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session!.access_token}`,
        },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error('Falha ao atualizar questão');
      return res.json() as Promise<QuestionBankItem>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['question-bank', 'list'] });
    },
  });
}

/** Desativa (soft-delete) uma questão. */
export function useDeactivateQuestion() {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/question-bank/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session!.access_token}` },
      });
      if (!res.ok) throw new Error('Falha ao desativar questão');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['question-bank', 'list'] });
      queryClient.invalidateQueries({ queryKey: ['disciplines'] });
    },
  });
}
