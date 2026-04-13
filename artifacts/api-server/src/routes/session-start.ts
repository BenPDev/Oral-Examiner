import { Router, Request, Response } from 'express';
import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { authenticateRequest } from '../lib/supabase-server';

const router = Router();

const difficultySchema = z.enum(['Padrao', 'Dificil', 'Banca Real']);
const difficultyLegacySchema = z.enum(['facil', 'medio', 'dificil']);

const questionBankSchema = z.object({
  questions: z.array(z.object({
    question_text: z.string(),
    ideal_answer: z.string(),
    topic: z.string(),
    difficulty: z.enum(['Padrao', 'Dificil', 'Banca Real']),
  }))
});

const difficultyPromptMap: Record<z.infer<typeof difficultySchema>, string> = {
  Padrao: 'médio',
  Dificil: 'difícil',
  'Banca Real': 'banca real',
};

const difficultyToDbMap: Record<z.infer<typeof difficultySchema>, string> = {
  Padrao: 'Padrao',
  Dificil: 'Dificil',
  'Banca Real': 'Banca Real',
};

const normalizeDifficulty = (value: unknown): z.infer<typeof difficultySchema> | null => {
  const modern = difficultySchema.safeParse(value);
  if (modern.success) return modern.data;
  const legacy = difficultyLegacySchema.safeParse(value);
  if (!legacy.success) return null;
  return legacy.data === 'medio' ? 'Padrao' : legacy.data === 'dificil' ? 'Dificil' : 'Padrao';
};

router.post('/', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) {
    res.status(401).json({ error: auth.error });
    return;
  }
  const { user, supabase } = auth;
  const difficulty = normalizeDifficulty(req.body.difficulty);
  const { subject, questionsCount = 4 } = req.body;

  if (!subject || !difficulty) {
    res.status(400).json({ error: 'Missing or invalid subject or difficulty' });
    return;
  }

  try {
    const { object } = await generateObject({
      model: google('gemini-2.5-flash'),
      schema: questionBankSchema,
      prompt: `Voce e um examinador de concurso para Delegado de Policia.
Gere ${questionsCount} questoes de prova oral sobre: "${subject}".
Dificuldade: ${difficultyPromptMap[difficulty]}.
Cada questao deve ter uma resposta-modelo (ideal_answer) completa baseada na legislacao brasileira.
As questoes NAO devem se repetir e devem cobrir diferentes topicos dentro do tema.

IMPORTANTE: a dificuldade de cada questao no JSON deve ser exatamente um destes valores: "Padrao", "Dificil", "Banca Real".`,
    });

    const { data: session, error: sessionError } = await supabase
      .from('sessions')
      .insert({ user_id: user.id, subject, difficulty: difficultyToDbMap[difficulty], questions_count: object.questions.length })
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
