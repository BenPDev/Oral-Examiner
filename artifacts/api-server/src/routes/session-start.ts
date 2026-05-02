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

const bancaPromptMap: Record<string, string> = {
  'CESPE': 'seguindo o estilo CESPE/CEBRASPE: questões abertas que exigem fundamentação sólida, citação de jurisprudência do STF/STJ e artigos específicos. Evite questões puramente conceituais.',
  'FCC': 'seguindo o estilo FCC: questões mais objetivas, com foco na literalidade dos textos legais (CP, CPP, CF). Pergunte sobre institutos específicos, prazos e procedimentos.',
  'VUNESP': 'seguindo o estilo VUNESP: mix equilibrado entre teoria e prática, com casos concretos hipotéticos que exigem aplicação da lei ao fato.',
  'FUNDEP': 'seguindo o estilo FUNDEP: questões detalhistas que cobram doutrina majoritária e divergências doutrinárias, além de legislação específica estadual.',
  'Banca Própria': 'seguindo o estilo de banca própria da corporação: questões variadas com foco na realidade operacional da Delegacia de Polícia, procedimentos internos e legislação estadual.',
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
  const { subject, questionsCount = 4, banca = 'Banca Própria', arguicaoMode = false } = req.body;
  const difficulty = normalizeDifficulty(req.body.difficulty);

  req.log.info({ raw_difficulty: req.body.difficulty, normalized: difficulty, banca, arguicaoMode }, '[session-start] difficulty received');

  if (!subject || !difficulty) {
    res.status(400).json({ error: `Missing or invalid subject or difficulty. Received: "${req.body.difficulty}"` });
    return;
  }

  const bancaInstruction = bancaPromptMap[banca] || bancaPromptMap['Banca Própria'];

  try {
    const { object } = await generateObject({
      model: google('gemini-2.5-flash-lite'),
      schema: questionBankSchema,
      prompt: `Voce e um examinador de concurso para Delegado de Policia no Brasil.
Gere ${questionsCount} questoes de prova oral sobre: "${subject}".
Nivel de dificuldade: ${difficultyPromptMap[difficulty]}.
Estilo da banca: ${bancaInstruction}
Cada questao deve ter uma resposta-modelo (ideal_answer) completa baseada na legislacao brasileira.
As questoes NAO devem se repetir e devem cobrir diferentes topicos dentro do tema.

IMPORTANTE: o campo difficulty de cada questao no JSON deve ser exatamente um destes valores: "Padrão", "Difícil", "Banca Real".`,
    });

    req.log.info({ difficulty, banca, arguicaoMode }, '[session-start] inserting session with difficulty');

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
      arguicao_mode: arguicaoMode,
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
