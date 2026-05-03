import { Router, Request, Response } from 'express';
import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { authenticateRequest, createServiceClient } from '../lib/supabase-server';

const router = Router();

// ─── Constants ────────────────────────────────────────────────────────────────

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
  'Padrão':     'médio',
  'Difícil':    'difícil',
  'Banca Real': 'banca real — questões abertas exigentes com fundamentação detalhada',
};

const bancaPromptMap: Record<string, string> = {
  'CESPE':       'seguindo o estilo CESPE/CEBRASPE: questões abertas que exigem fundamentação sólida, citação de jurisprudência do STF/STJ e artigos específicos. Evite questões puramente conceituais.',
  'FCC':         'seguindo o estilo FCC: questões mais objetivas, com foco na literalidade dos textos legais (CP, CPP, CF). Pergunte sobre institutos específicos, prazos e procedimentos.',
  'VUNESP':      'seguindo o estilo VUNESP: mix equilibrado entre teoria e prática, com casos concretos hipotéticos que exigem aplicação da lei ao fato.',
  'FUNDEP':      'seguindo o estilo FUNDEP: questões detalhistas que cobram doutrina majoritária e divergências doutrinárias, além de legislação específica estadual.',
  'Banca Própria': 'seguindo o estilo de banca própria da corporação: questões variadas com foco na realidade operacional da Delegacia de Polícia, procedimentos internos e legislação estadual.',
};

function normalizeDifficulty(raw: unknown): DbDifficulty | null {
  if (typeof raw !== 'string') return null;
  const upper = raw.trim();
  const exactMap: Record<string, DbDifficulty> = {
    'Padrão':     'Padrão',
    'Padrao':     'Padrão',
    'padrao':     'Padrão',
    'facil':      'Padrão',
    'Facil':      'Padrão',
    'Difícil':    'Difícil',
    'Dificil':    'Difícil',
    'dificil':    'Difícil',
    'medio':      'Difícil',
    'Medio':      'Difícil',
    'Banca Real': 'Banca Real',
    'banca real': 'Banca Real',
  };
  return exactMap[upper] ?? null;
}

// ─── Leitner question picker (mirrors /question-bank/next logic) ──────────────

async function pickLeitnerQuestions(
  userId: string,
  discipline: string,
  count: number,
) {
  const supabase = createServiceClient();
  const now = new Date().toISOString();

  const { data: allQs, error: qErr } = await supabase
    .from('question_bank')
    .select('id, discipline, topic, question_text, reference_answer, keywords, source_banca, source_year')
    .eq('discipline', discipline)
    .eq('active', true);

  if (qErr) throw qErr;
  if (!allQs?.length) return { questions: [], bankQuestions: [] };

  const allIds = allQs.map(q => q.id);

  const { data: progress, error: pErr } = await supabase
    .from('user_question_progress')
    .select('question_id, bucket, status, next_review_at, last_reviewed_at')
    .eq('user_id', userId)
    .in('question_id', allIds);

  if (pErr) throw pErr;

  const progressMap = new Map((progress ?? []).map(p => [p.question_id, p]));

  const unseen: typeof allQs = [];
  const dueB1: typeof allQs  = [];
  const dueB2: typeof allQs  = [];
  const dueB3: typeof allQs  = [];
  const notDue: typeof allQs = [];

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

  const selected: typeof allQs = [];
  const pick = (pool: typeof allQs) => {
    for (const q of pool) {
      if (selected.length >= count) break;
      selected.push(q);
    }
  };

  pick(unseen);
  pick(dueB1);
  pick(dueB2);
  pick(dueB3);
  if (selected.length < count) {
    const sorted = [...notDue].sort((a, b) => {
      const pa = progressMap.get(a.id)?.last_reviewed_at ?? '';
      const pb = progressMap.get(b.id)?.last_reviewed_at ?? '';
      return pa < pb ? -1 : 1;
    });
    pick(sorted);
  }

  return { questions: selected, bankQuestions: allQs };
}

// ─── Route ────────────────────────────────────────────────────────────────────

router.post('/', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) {
    res.status(401).json({ error: auth.error });
    return;
  }
  const { user, supabase } = auth;

  const { mode = 'ai', questionsCount = 4 } = req.body;

  // ── MODE: CURATED ──────────────────────────────────────────────────────────
  if (mode === 'curated') {
    const { discipline } = req.body;
    const count = Math.min(Math.max(1, Number(questionsCount)), 20);

    if (!discipline) {
      res.status(400).json({ error: 'discipline is required for curated mode' });
      return;
    }

    try {
      const { questions: bankQs } = await pickLeitnerQuestions(user.id, discipline, count);

      if (bankQs.length === 0) {
        res.status(422).json({
          error: `Nenhuma questão disponível para a matéria "${discipline}". Aguarde a curadoria do banco.`,
        });
        return;
      }

      const { data: session, error: sessionError } = await supabase
        .from('sessions')
        .insert({
          user_id:       user.id,
          subject:       discipline,
          discipline:    discipline,
          difficulty:    'Padrão',
          questions_count: bankQs.length,
        })
        .select()
        .single();

      if (sessionError) throw sessionError;

      const questionsToInsert = bankQs.map((q, idx) => ({
        id:               crypto.randomUUID(),
        session_id:       session.id,
        user_id:          user.id,
        question_text:    q.question_text,
        ideal_answer:     q.reference_answer,
        topic:            q.topic,
        difficulty:       'Padrão' as const,
        order_index:      idx + 1,
        bank_question_id: q.id,   // link to origin in question_bank for evaluation enrichment
      }));

      const { error: questionsError } = await supabase.from('questions').insert(questionsToInsert);
      if (questionsError) throw questionsError;

      // bank_question_map: maps session question_id → bank question id
      // Used by frontend to sync Leitner after evaluation
      const bankQuestionMap: Record<string, string> = {};
      questionsToInsert.forEach((q, idx) => {
        bankQuestionMap[q.id] = bankQs[idx].id;
      });

      req.log.info(
        { discipline, count: bankQs.length, session_id: session.id },
        '[session-start] curated session created',
      );

      res.json({
        session_id: session.id,
        mode: 'curated',
        discipline,
        bank_question_map: bankQuestionMap,
        questions: questionsToInsert.map(q => ({
          id:           q.id,
          question_text: q.question_text,
          topic:        q.topic,
          order_index:  q.order_index,
        })),
        total: questionsToInsert.length,
      });
      return;
    } catch (error: any) {
      req.log.error({ err: error }, '[session-start] curated error');
      res.status(500).json({ error: error.message });
      return;
    }
  }

  // ── MODE: AI (default) ─────────────────────────────────────────────────────
  const { subject, banca = 'Banca Própria' } = req.body;
  const difficulty = normalizeDifficulty(req.body.difficulty);

  req.log.info(
    { raw_difficulty: req.body.difficulty, normalized: difficulty, banca },
    '[session-start] ai mode difficulty received',
  );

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

    req.log.info({ difficulty, banca }, '[session-start] inserting ai session');

    const { data: session, error: sessionError } = await supabase
      .from('sessions')
      .insert({ user_id: user.id, subject, difficulty, questions_count: object.questions.length })
      .select()
      .single();

    if (sessionError) throw sessionError;

    const questionsToInsert = object.questions.map((q, idx) => ({
      id:           crypto.randomUUID(),
      session_id:   session.id,
      user_id:      user.id,
      question_text: q.question_text,
      ideal_answer: q.ideal_answer,
      topic:        q.topic,
      difficulty:   q.difficulty,
      order_index:  idx + 1,
    }));

    const { error: questionsError } = await supabase.from('questions').insert(questionsToInsert);
    if (questionsError) throw questionsError;

    res.json({
      session_id: session.id,
      mode: 'ai',
      questions: questionsToInsert.map(q => ({
        id:           q.id,
        question_text: q.question_text,
        topic:        q.topic,
        order_index:  q.order_index,
      })),
      total: questionsToInsert.length,
    });
  } catch (error: any) {
    req.log.error({ err: error }, '[session-start] ai error');
    res.status(500).json({ error: error.message });
  }
});

export default router;
