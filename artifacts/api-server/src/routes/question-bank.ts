import { Router, Request, Response } from 'express';
import { authenticateRequest, createServiceClient } from '../lib/supabase-server';

const router = Router();

// ─── Leitner scoring helpers ─────────────────────────────────────────────────

function computeProgress(score: number): { bucket: number; status: string; daysUntilReview: number } {
  if (score >= 7.5) return { bucket: 3, status: 'correct',   daysUntilReview: 7 };
  if (score >= 5)   return { bucket: 2, status: 'improving', daysUntilReview: 3 };
  return               { bucket: 1, status: 'wrong',     daysUntilReview: 1 };
}

function addDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

// ─── GET /api/question-bank ───────────────────────────────────────────────────
// Lista questões com filtros opcionais. Paginável.
// Query params: discipline, topic, source_banca, active (default true), limit (default 20), offset (default 0)

router.get('/', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) { res.status(401).json({ error: auth.error }); return; }

  const {
    discipline,
    topic,
    source_banca,
    active = 'true',
    limit  = '20',
    offset = '0',
  } = req.query as Record<string, string>;

  try {
    const supabase = createServiceClient();

    let q = supabase
      .from('question_bank')
      .select('id, discipline, topic, question_text, keywords, source, source_banca, source_year, active, created_at', { count: 'exact' })
      .eq('active', active !== 'false')
      .order('discipline')
      .order('topic')
      .range(Number(offset), Number(offset) + Number(limit) - 1);

    if (discipline)   q = q.eq('discipline', discipline);
    if (topic)        q = q.ilike('topic', `%${topic}%`);
    if (source_banca) q = q.eq('source_banca', source_banca);

    const { data, error, count } = await q;
    if (error) throw error;

    res.json({ questions: data ?? [], total: count ?? 0 });
  } catch (err: any) {
    req.log.error({ err }, '[question-bank] GET error');
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/question-bank/progress ─────────────────────────────────────────
// Performance do usuário agregada por matéria (alimenta dashboard).
// Também retorna total de questões disponíveis por matéria para mostrar % de cobertura.

router.get('/progress', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) { res.status(401).json({ error: auth.error }); return; }
  const { user } = auth;

  try {
    const supabase = createServiceClient();

    const [{ data: stats, error: sErr }, { data: totals, error: tErr }] =
      await Promise.all([
        // User's progress per discipline
        supabase
          .from('user_question_progress')
          .select(`
            status,
            last_score,
            attempts,
            last_reviewed_at,
            question_bank!inner(discipline)
          `)
          .eq('user_id', user.id),

        // Total active questions per discipline
        supabase
          .from('question_bank')
          .select('discipline')
          .eq('active', true),
      ]);

    if (sErr) throw sErr;
    if (tErr) throw tErr;

    // Aggregate totals per discipline
    const totalMap: Record<string, number> = {};
    for (const row of totals ?? []) {
      totalMap[row.discipline] = (totalMap[row.discipline] ?? 0) + 1;
    }

    // Aggregate user stats per discipline
    type DisciplineStat = {
      discipline: string;
      total_available: number;
      total_seen: number;
      total_correct: number;
      total_improving: number;
      total_wrong: number;
      avg_score: number | null;
      total_attempts: number;
      last_activity_at: string | null;
    };

    const statMap: Record<string, DisciplineStat> = {};

    for (const row of stats ?? []) {
      const disc = (row.question_bank as any).discipline as string;
      if (!statMap[disc]) {
        statMap[disc] = {
          discipline:       disc,
          total_available:  totalMap[disc] ?? 0,
          total_seen:       0,
          total_correct:    0,
          total_improving:  0,
          total_wrong:      0,
          avg_score:        null,
          total_attempts:   0,
          last_activity_at: null,
        };
      }
      const s = statMap[disc];
      s.total_seen++;
      s.total_attempts += row.attempts ?? 0;
      if (row.status === 'correct')   s.total_correct++;
      if (row.status === 'improving') s.total_improving++;
      if (row.status === 'wrong')     s.total_wrong++;
      if (row.last_score != null) {
        s.avg_score = s.avg_score == null
          ? row.last_score
          : Math.round(((s.avg_score * (s.total_seen - 1) + row.last_score) / s.total_seen) * 100) / 100;
      }
      if (row.last_reviewed_at) {
        if (!s.last_activity_at || row.last_reviewed_at > s.last_activity_at) {
          s.last_activity_at = row.last_reviewed_at;
        }
      }
    }

    // Merge with disciplines that have 0 progress
    for (const [disc, total] of Object.entries(totalMap)) {
      if (!statMap[disc]) {
        statMap[disc] = {
          discipline:       disc,
          total_available:  total,
          total_seen:       0,
          total_correct:    0,
          total_improving:  0,
          total_wrong:      0,
          avg_score:        null,
          total_attempts:   0,
          last_activity_at: null,
        };
      }
    }

    const result = Object.values(statMap).sort((a, b) =>
      a.discipline.localeCompare(b.discipline, 'pt-BR'),
    );

    req.log.info({ user_id: user.id, disciplines: result.length }, '[question-bank] progress served');
    res.json(result);
  } catch (err: any) {
    req.log.error({ err }, '[question-bank] progress error');
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/question-bank/next ─────────────────────────────────────────────
// Retorna N questões para a próxima sessão usando o algoritmo Leitner.
// Ordem de prioridade:
//   1. Nunca vistas (sem registro em user_question_progress)
//   2. Vencidas para revisão (next_review_at <= agora), balde 1 → 2 → 3
//   3. Completar com as mais antigas revisadas
// Query params: discipline (obrigatório), count (default 5)

router.get('/next', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) { res.status(401).json({ error: auth.error }); return; }
  const { user } = auth;

  const { discipline, count = '5' } = req.query as Record<string, string>;
  const needed = Math.min(Math.max(1, Number(count)), 20);

  if (!discipline) {
    res.status(400).json({ error: 'discipline is required' });
    return;
  }

  try {
    const supabase = createServiceClient();
    const now = new Date().toISOString();

    // All active questions in this discipline
    const { data: allQs, error: qErr } = await supabase
      .from('question_bank')
      .select('id, discipline, topic, question_text, reference_answer, keywords, source_banca, source_year')
      .eq('discipline', discipline)
      .eq('active', true);

    if (qErr) throw qErr;
    if (!allQs?.length) {
      res.json({ questions: [], total_available: 0, discipline });
      return;
    }

    const allIds = allQs.map(q => q.id);

    // User's progress for these questions
    const { data: progress, error: pErr } = await supabase
      .from('user_question_progress')
      .select('question_id, bucket, status, next_review_at, last_reviewed_at')
      .eq('user_id', user.id)
      .in('question_id', allIds);

    if (pErr) throw pErr;

    const progressMap = new Map((progress ?? []).map(p => [p.question_id, p]));

    const unseen:    typeof allQs = [];
    const dueB1:     typeof allQs = [];
    const dueB2:     typeof allQs = [];
    const dueB3:     typeof allQs = [];
    const notDue:    typeof allQs = [];

    for (const q of allQs) {
      const p = progressMap.get(q.id);
      if (!p) { unseen.push(q); continue; }
      const isDue = !p.next_review_at || p.next_review_at <= now;
      if (isDue) {
        if (p.bucket === 1) dueB1.push(q);
        else if (p.bucket === 2) dueB2.push(q);
        else dueB3.push(q);
      } else {
        notDue.push(q);
      }
    }

    // Build selection in priority order
    const selected: typeof allQs = [];
    const pick = (pool: typeof allQs) => {
      for (const q of pool) {
        if (selected.length >= needed) break;
        selected.push(q);
      }
    };

    pick(unseen);
    pick(dueB1);
    pick(dueB2);
    pick(dueB3);
    // Fill with notDue sorted by oldest review (least recently studied)
    if (selected.length < needed) {
      const sorted = [...notDue].sort((a, b) => {
        const pa = progressMap.get(a.id)?.last_reviewed_at ?? '';
        const pb = progressMap.get(b.id)?.last_reviewed_at ?? '';
        return pa < pb ? -1 : 1;
      });
      pick(sorted);
    }

    // Attach user progress to each question for the frontend
    const result = selected.map(q => ({
      ...q,
      progress: progressMap.get(q.id) ?? null,
    }));

    req.log.info(
      { user_id: user.id, discipline, selected: result.length, unseen: unseen.length },
      '[question-bank] next served',
    );

    res.json({
      questions:       result,
      total_available: allQs.length,
      total_unseen:    unseen.length,
      discipline,
    });
  } catch (err: any) {
    req.log.error({ err }, '[question-bank] next error');
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/question-bank/:id ──────────────────────────────────────────────
// Retorna uma questão específica com todos os campos (incluindo reference_answer).

router.get('/:id', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) { res.status(401).json({ error: auth.error }); return; }

  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('question_bank')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error || !data) { res.status(404).json({ error: 'Question not found' }); return; }
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/question-bank ─────────────────────────────────────────────────
// Adiciona uma nova questão ao banco curado.

router.post('/', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) { res.status(401).json({ error: auth.error }); return; }

  const { discipline, topic, question_text, reference_answer, keywords, source, source_banca, source_year } = req.body;

  if (!discipline || !topic || !question_text || !reference_answer) {
    res.status(400).json({ error: 'discipline, topic, question_text and reference_answer are required' });
    return;
  }

  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('question_bank')
      .insert({
        discipline,
        topic,
        question_text,
        reference_answer,
        keywords: keywords ?? [],
        source:       source       ?? null,
        source_banca: source_banca ?? null,
        source_year:  source_year  ?? null,
      })
      .select()
      .single();

    if (error) throw error;

    req.log.info({ id: data.id, discipline }, '[question-bank] question created');
    res.status(201).json(data);
  } catch (err: any) {
    req.log.error({ err }, '[question-bank] POST error');
    res.status(500).json({ error: err.message });
  }
});

// ─── PUT /api/question-bank/:id ──────────────────────────────────────────────
// Atualiza uma questão existente.

router.put('/:id', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) { res.status(401).json({ error: auth.error }); return; }

  const allowed = ['discipline', 'topic', 'question_text', 'reference_answer', 'keywords', 'source', 'source_banca', 'source_year', 'active'];
  const updates: Record<string, unknown> = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }
  if (!Object.keys(updates).length) {
    res.status(400).json({ error: 'No valid fields to update' });
    return;
  }
  updates.updated_at = new Date().toISOString();

  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('question_bank')
      .update(updates)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    req.log.info({ id: req.params.id }, '[question-bank] question updated');
    res.json(data);
  } catch (err: any) {
    req.log.error({ err }, '[question-bank] PUT error');
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE /api/question-bank/:id ───────────────────────────────────────────
// Soft-delete: marca a questão como inativa (não apaga dados históricos).

router.delete('/:id', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) { res.status(401).json({ error: auth.error }); return; }

  try {
    const supabase = createServiceClient();
    const { error } = await supabase
      .from('question_bank')
      .update({ active: false, updated_at: new Date().toISOString() })
      .eq('id', req.params.id);

    if (error) throw error;
    req.log.info({ id: req.params.id }, '[question-bank] question deactivated');
    res.status(204).end();
  } catch (err: any) {
    req.log.error({ err }, '[question-bank] DELETE error');
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/question-bank/:id/progress ────────────────────────────────────
// Registra ou atualiza o progresso do usuário em uma questão.
// Body: { score: number (0–10) }
// Calcula automaticamente o bucket Leitner e o próximo agendamento.

router.post('/:id/progress', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) { res.status(401).json({ error: auth.error }); return; }
  const { user } = auth;

  const score = Number(req.body.score);
  if (isNaN(score) || score < 0 || score > 10) {
    res.status(400).json({ error: 'score must be a number between 0 and 10' });
    return;
  }

  const questionId = req.params.id;
  const { bucket, status, daysUntilReview } = computeProgress(score);
  const now       = new Date().toISOString();
  const nextReview = addDays(daysUntilReview);

  try {
    const supabase = createServiceClient();

    // Check if record exists
    const { data: existing } = await supabase
      .from('user_question_progress')
      .select('id, attempts')
      .eq('user_id', user.id)
      .eq('question_id', questionId)
      .maybeSingle();

    let result;
    if (existing) {
      const { data, error } = await supabase
        .from('user_question_progress')
        .update({
          bucket,
          status,
          last_score:       score,
          attempts:         (existing.attempts ?? 0) + 1,
          next_review_at:   nextReview,
          last_reviewed_at: now,
          updated_at:       now,
        })
        .eq('id', existing.id)
        .select()
        .single();
      if (error) throw error;
      result = data;
    } else {
      const { data, error } = await supabase
        .from('user_question_progress')
        .insert({
          user_id:          user.id,
          question_id:      questionId,
          bucket,
          status,
          last_score:       score,
          attempts:         1,
          next_review_at:   nextReview,
          last_reviewed_at: now,
        })
        .select()
        .single();
      if (error) throw error;
      result = data;
    }

    req.log.info(
      { user_id: user.id, question_id: questionId, score, bucket, status },
      '[question-bank] progress updated',
    );
    res.json({ ...result, next_review_at: nextReview, days_until_review: daysUntilReview });
  } catch (err: any) {
    req.log.error({ err }, '[question-bank] progress POST error');
    res.status(500).json({ error: err.message });
  }
});

export default router;
