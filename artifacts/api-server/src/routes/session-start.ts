import { Router, Request, Response } from 'express';
import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { authenticateRequest } from '../lib/supabase-server';

const router = Router();

const difficultySchema = z.enum(['Padrao', 'Dificil', 'Banca Real']);

const questionBankSchema = z.object({
  questions: z.array(z.object({
    question_text: z.string(),
    ideal_answer: z.string(),
    topic: z.string(),
    difficulty: difficultySchema,
  }))
});

const difficultyPromptMap: Record<z.infer<typeof difficultySchema>, string> = {
  Padrao: 'médio',
  Dificil: 'difícil',
  'Banca Real': 'banca real',
};

router.post('/', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) {
    res.status(401).json({ error: auth.error });
    return;
  }
  const { user, supabase } = auth;
  const { subject, difficulty, questionsCount = 4 } = req.body;

  if (!subject || !difficulty || !difficultySchema.safeParse(difficulty).success) {
    res.status(400).json({ error: 'Missing or invalid subject or difficulty' });
    return;
  }

  const difficultyLabel = difficulty as z.infer<typeof difficultySchema>;

  try {
    const { object } = await generateObject({
      model: google('gemini-2.5-flash'),
      schema: questionBankSchema,
      prompt: `Voce e um examinador de concurso para Delegado de Policia.
Gere ${questionsCount} questoes de prova oral sobre: "${subject}".
Dificuldade: ${difficultyPromptMap[difficultyLabel]}.
Cada questao deve ter uma resposta-modelo (ideal_answer) completa baseada na legislacao brasileira.
As questoes NAO devem se repetir e devem cobrir diferentes topicos dentro do tema.

IMPORTANTE: a dificuldade de cada questao no JSON deve ser exatamente um destes valores: "Padrao", "Dificil", "Banca Real".`,
    });

    const { data: session, error: sessionError } = await supabase
      .from('sessions')
      .insert({ user_id: user.id, subject, difficulty: difficultyLabel, questions_count: object.questions.length })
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
