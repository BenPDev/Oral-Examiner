import { Router, Request, Response } from 'express';
import { authenticateRequest } from '../lib/supabase-server';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) {
    res.status(401).json({ error: auth.error });
    return;
  }
  const { user, supabase } = auth;

  try {
    const [sessionsResult, evalsResult] = await Promise.all([
      supabase
        .from('sessions')
        .select('id, subject, difficulty, questions_count, status, created_at, completed_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50),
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
      id: s.id,
      subject: s.subject,
      difficulty: s.difficulty,
      questions_count: s.questions_count,
      status: s.status,
      created_at: s.created_at,
      completed_at: s.completed_at,
      final_score: evalMap.get(s.id) ?? null,
    }));

    res.json(sessions);
  } catch (error: any) {
    req.log.error({ err: error }, '[sessions] error');
    res.status(500).json({ error: error.message });
  }
});

export default router;
