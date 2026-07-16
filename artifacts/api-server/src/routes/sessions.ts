import { Router, Request, Response } from 'express';
import { authenticateRequest, createServiceClient } from '../lib/supabase-server';

const router = Router();

// ── GET /api/sessions/:id/evaluation ─────────────────────────────────────────

router.get('/:id/evaluation', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) { res.status(401).json({ error: auth.error }); return; }
  const { user } = auth;
  const sessionId = req.params.id;

  try {
    // Use service role to bypass RLS (safe: explicit user_id filter below)
    const svc = createServiceClient();
    const { data, error } = await svc
      .from('evaluations')
      .select('final_score, overall_feedback, insights, turns_analysis, raw_response')
      .eq('session_id', sessionId)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      req.log.error({ err: error, session_id: sessionId }, '[evaluation] db error');
      throw error;
    }
    if (!data) {
      req.log.info({ session_id: sessionId, user_id: user.id }, '[evaluation] not found in db');
      res.status(404).json({ error: 'Evaluation not found' });
      return;
    }

    req.log.info({ session_id: sessionId }, '[evaluation] served from db');

    // Merge study_agenda from raw_response into the response
    const raw = (data.raw_response as Record<string, unknown> | null) ?? {};
    res.json({
      final_score:      data.final_score,
      overall_feedback: data.overall_feedback,
      insights:         data.insights,
      turns_analysis:   data.turns_analysis,
      study_agenda:     raw['study_agenda'] ?? [],
    });
  } catch (error: any) {
    req.log.error({ err: error }, '[evaluation] error');
    res.status(500).json({ error: error.message });
  }
});

// ── GET /api/sessions/:id ─────────────────────────────────────────────────────

router.get('/:id', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) { res.status(401).json({ error: auth.error }); return; }
  const { user, supabase } = auth;
  const sessionId = req.params.id;

  try {
    const { data, error } = await supabase
      .from('sessions')
      .select('id, subject, discipline, difficulty, questions_count, status, created_at, completed_at')
      .eq('id', sessionId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (error || !data) { res.status(404).json({ error: 'Session not found' }); return; }

    res.json(data);
  } catch (error: any) {
    req.log.error({ err: error }, '[session-meta] error');
    res.status(500).json({ error: error.message });
  }
});

// ── GET /api/sessions ─────────────────────────────────────────────────────────

router.get('/', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) {
    res.status(401).json({ error: auth.error });
    return;
  }
  const { user, supabase } = auth;

  try {
    // Try with discipline column; fall back gracefully if migration hasn't been run yet
    let sessionsResult = await supabase
      .from('sessions')
      .select('id, subject, discipline, difficulty, questions_count, status, created_at, completed_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    // discipline column doesn't exist yet (migration not run) — retry without it
    if (sessionsResult.error && (sessionsResult.error as any).code === '42703') {
      sessionsResult = await supabase
        .from('sessions')
        .select('id, subject, difficulty, questions_count, status, created_at, completed_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);
    }

    const [evalsResult] = await Promise.all([
      supabase
        .from('evaluations')
        .select('session_id, final_score')
        .eq('user_id', user.id),
    ]);

    if (sessionsResult.error) throw sessionsResult.error;

    const evalMap = new Map<string, number>(
      (evalsResult.data || []).map((e: any) => [e.session_id, e.final_score])
    );

    const sessions = (sessionsResult.data || []).map((s: any) => ({
      id:              s.id,
      subject:         s.subject,
      discipline:      s.discipline ?? null,
      difficulty:      s.difficulty,
      questions_count: s.questions_count,
      status:          s.status,
      created_at:      s.created_at,
      completed_at:    s.completed_at,
      final_score:     evalMap.get(s.id) ?? null,
    }));

    res.json(sessions);
  } catch (error: any) {
    req.log.error({ err: error }, '[sessions] error');
    res.status(500).json({ error: error.message });
  }
});

export default router;
