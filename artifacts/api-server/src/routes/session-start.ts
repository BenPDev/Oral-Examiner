import { Router, Request, Response } from 'express';
import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { authenticateRequest } from '../lib/supabase-server';

const router = Router();

const DB_DIFFICULTIES = ['Padrão', 'Difícil', 'Banca Real'] as const;
type DbDifficulty = typeof DB_DIFFICULTIES[number];

const questionBankSchema = z.object({
  questions: z.array(z.object({
    question_text: z.string(),
    ideal_answer: z.string(),
    topic: z.string(),
    difficulty: z.enum(['Padrão', 'Difícil', 'Banca Real']),
  }))
});

const difficultyPromptMap: Record<DbDifficulty, string> = {
  'Padrão': 'médio',
  'Difícil': 'difícil',
  'Banca Real': 'banca real — questões abertas exigentes com fundamentação detalhada',
};

function normalizeDifficulty(raw: unknown): DbDifficulty | null {
  if (typeof raw !== 'string') return null;
  const upper = raw.trim();

  const exactMap: Record<string, DbDifficulty> = {
    'Padrão': 'Padrão',
    'Padrao': 'Padrão',
    'padrao': 'Padrão',
    'facil': 'Padrão',
    'Facil': 'Padrão',
    'Difícil': 'Difícil',
    'Dificil': 'Difícil',
    'dificil': 'Difícil',
    'medio': 'Difícil',
    'Medio': 'Difícil',
    'Banca Real': 'Banca Real',
    'banca real': 'Banca Real',
  };

  return exactMap[upper] ?? null;
}

router.post('/', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) {
    res.status(401).json({ error: auth.error });
    return;
  }
  const { user, supabase } = auth;
  const { subject, questionsCount = 4 } = req.body;
  const difficulty = normalizeDifficulty(req.body.difficulty);

  req.log.info({ raw_difficulty: req.body.difficulty, normalized: difficulty }, '[session-start] difficulty received');

  if (!subject || !difficulty) {
    res.status(400).json({ error: `Missing or invalid subject or difficulty. Received: "${req.body.difficulty}"` });
    return;
  }

  try {
    const { object } = await generateObject({
      model: google('gemini-2.5-flash-lite'),
      schema: questionBankSchema,
      prompt: `Voce e um examinador de concurso para Delegado de Policia.
Gere ${questionsCount} questoes de prova oral sobre: "${subject}".
Nivel de dificuldade: ${difficultyPromptMap[difficulty]}.
Cada questao deve ter uma resposta-modelo (ideal_answer) completa baseada na legislacao brasileira.
As questoes NAO devem se repetir e devem cobrir diferentes topicos dentro do tema.

IMPORTANTE: o campo difficulty de cada questao no JSON deve ser exatamente um destes valores: "Padrão", "Difícil", "Banca Real".`,
    });

    req.log.info({ difficulty }, '[session-start] inserting session with difficulty');

    const { data: session, error: sessionError } = await supabase
      .from('sessions')
      .insert({ user_id: user.id, subject, difficulty, questions_count: object.questions.length })
      .select()
      .single();

    if (sessionError) throw sessionError;

    const questionsToInsert = object.questions.map((q, idx) => ({
      id: crypto.randomUUID(),
      session_id: session.id,
      user_id: user.id,
      question_text: q.question_text,
      ideal_answer: q.ideal_answer,
      topic: q.topic,
      difficulty: q.difficulty,
      order_index: idx + 1,
    }));

    const { error: questionsError } = await supabase.from('questions').insert(questionsToInsert);
    if (questionsError) throw questionsError;

    res.json({
      session_id: session.id,
      questions: questionsToInsert.map(q => ({
        id: q.id,
        question_text: q.question_text,
        topic: q.topic,
        order_index: q.order_index,
      })),
      total: questionsToInsert.length,
    });
  } catch (error: any) {
    req.log.error({ err: error }, '[session-start] error');
    res.status(500).json({ error: error.message });
  }
});

export default router;
