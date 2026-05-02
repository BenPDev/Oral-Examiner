import { Router, Request, Response } from 'express';
import { authenticateRequest } from '../lib/supabase-server';

const router = Router();

router.get('/:id/questions', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) {
    res.status(401).json({ error: auth.error });
    return;
  }
  const { user, supabase } = auth;
  const sessionId = req.params.id;

  try {
    const { data: session, error: sessionError } = await supabase
      .from('sessions')
      .select('id, subject, difficulty, questions_count, status')
      .eq('id', sessionId)
      .eq('user_id', user.id)
      .single();

    if (sessionError || !session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    const { data: questions, error: questionsError } = await supabase
      .from('questions')
      .select('id, question_text, topic, order_index')
      .eq('session_id', sessionId)
      .eq('user_id', user.id)
      .order('order_index', { ascending: true });

    if (questionsError) throw questionsError;

    res.json({ session, questions: questions || [] });
  } catch (error: any) {
    req.log.error({ err: error }, '[session-questions] error');
    res.status(500).json({ error: error.message });
  }
});

export default router;
