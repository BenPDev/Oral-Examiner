import { Router, Request, Response } from 'express';
import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { authenticateRequest } from '../lib/supabase-server';

const router = Router();

// ── Output schema — identical for both modes ──────────────────────────────────

const evaluationSchema = z.object({
  final_score: z.number().min(0).max(10),
  overall_feedback: z.string(),
  insights: z.array(z.object({
    type: z.enum(['strength', 'weakness', 'critical_omission']),
    text: z.string(),
  })),
  turns_analysis: z.array(z.object({
    turn_number: z.number(),
    question_text: z.string(),
    score: z.number().min(0).max(10),
    feedback: z.string(),
    key_points_hit: z.array(z.string()),
    key_points_missed: z.array(z.string()),
  })),
});

// ── Prompt builders ───────────────────────────────────────────────────────────

interface CombinedQuestion {
  turn_number: number;
  question: string;
  ideal_answer: string;
  candidate_answer: string;
  required_keywords?: string[]; // only for curated sessions
}

function buildAiPrompt(combined: CombinedQuestion[]): string {
  return `Voce e um examinador senior de concurso para Delegado de Policia no Brasil.
Avalie as respostas do candidato com base nos gabaritos fornecidos.
Seja rigoroso e objetivo. Use terminologia juridica brasileira.

Dados da sessao:
${JSON.stringify(combined, null, 2)}

Avalie cada resposta comparando com o gabarito ideal. Identifique:
- Pontos fortes (teses corretas, jurisprudencia citada, fundamentacao adequada)
- Fraquezas (lacunas, imprecisoes tecnicas)
- Omissoes criticas (teses obrigatorias nao mencionadas)

Gere uma nota final de 0 a 10 e feedback geral profissional.`;
}

function buildCuratedPrompt(combined: CombinedQuestion[]): string {
  const questionsBlock = combined.map(q => ({
    turn_number: q.turn_number,
    question: q.question,
    gabarito_oficial: q.ideal_answer,
    conceitos_obrigatorios: q.required_keywords ?? [],
    resposta_do_candidato: q.candidate_answer,
  }));

  return `Voce e um examinador senior de concurso para Delegado de Policia no Brasil.

Esta sessao utilizou questoes curadas com gabaritos oficiais elaborados por especialistas.
Use o gabarito como verdade absoluta — nao flexibilize os criterios.

Para cada questao, avalie a resposta do candidato com base em:
1. O gabarito oficial (referencia principal)
2. Os conceitos juridicos obrigatorios listados em "conceitos_obrigatorios"
   — cada conceito obrigatorio nao mencionado deve aparecer em key_points_missed
   — cada conceito obrigatorio corretamente abordado deve aparecer em key_points_hit
3. A qualidade da fundamentacao juridica (citacao de artigos, principios, jurisprudencia)

Penalize omissoes de conceitos obrigatorios com maior rigor do que no modo livre.
Seja preciso: o campo key_points_hit e key_points_missed deve cobrir todos os conceitos_obrigatorios.

Dados da sessao:
${JSON.stringify(questionsBlock, null, 2)}

Gere uma nota final de 0 a 10 e feedback geral profissional em portugues.`;
}

// ── Route ─────────────────────────────────────────────────────────────────────

router.post('/', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) {
    res.status(401).json({ error: auth.error });
    return;
  }
  const { user, supabase } = auth;
  const { session_id } = req.body;

  if (!session_id) {
    res.status(400).json({ error: 'Missing session_id' });
    return;
  }

  try {
    // ── 1. Load session metadata (mode detection via discipline column) ────────
    const { data: sessionRow, error: sessionErr } = await supabase
      .from('sessions')
      .select('discipline')
      .eq('id', session_id)
      .eq('user_id', user.id)
      .single();

    if (sessionErr) throw sessionErr;

    const isCurated = !!sessionRow?.discipline;

    // ── 2. Load turns ─────────────────────────────────────────────────────────
    const { data: turns } = await supabase
      .from('turns')
      .select('turn_number, transcription, question_id')
      .eq('session_id', session_id)
      .order('turn_number', { ascending: true });

    // ── 3. Load questions (include bank_question_id for curated sessions) ─────
    const { data: questions } = await supabase
      .from('questions')
      .select('id, question_text, ideal_answer, order_index, bank_question_id')
      .eq('session_id', session_id)
      .order('order_index', { ascending: true });

    if (!turns || !questions || turns.length === 0) {
      res.status(400).json({ error: 'No turns found for this session' });
      return;
    }

    // ── 4. For curated sessions: fetch keywords from question_bank ─────────────
    let keywordsMap = new Map<string, string[]>(); // bank_question_id → keywords[]

    if (isCurated) {
      const bankIds = questions
        .map(q => q.bank_question_id)
        .filter((id): id is string => !!id);

      if (bankIds.length > 0) {
        const { data: bankRows } = await supabase
          .from('question_bank')
          .select('id, keywords')
          .in('id', bankIds);

        if (bankRows) {
          for (const row of bankRows) {
            keywordsMap.set(row.id, Array.isArray(row.keywords) ? row.keywords : []);
          }
        }
      }
    }

    // ── 5. Build combined payload ─────────────────────────────────────────────
    const combined: CombinedQuestion[] = questions.map(q => {
      const turn = turns.find(t => t.question_id === q.id);
      const entry: CombinedQuestion = {
        turn_number:      q.order_index,
        question:         q.question_text,
        ideal_answer:     q.ideal_answer,
        candidate_answer: turn?.transcription || '[Sem resposta gravada]',
      };
      if (isCurated && q.bank_question_id) {
        const kws = keywordsMap.get(q.bank_question_id) ?? [];
        if (kws.length > 0) entry.required_keywords = kws;
      }
      return entry;
    });

    // ── 6. Select prompt by mode ──────────────────────────────────────────────
    const prompt = isCurated ? buildCuratedPrompt(combined) : buildAiPrompt(combined);

    req.log.info(
      { session_id, isCurated, questions: combined.length },
      '[evaluate] generating evaluation',
    );

    const { object } = await generateObject({
      model: google('gemini-2.5-flash'),
      schema: evaluationSchema,
      prompt,
    });

    // ── 7. Persist evaluation ─────────────────────────────────────────────────
    const { data: existing } = await supabase
      .from('evaluations')
      .select('id')
      .eq('session_id', session_id)
      .maybeSingle();

    if (existing?.id) {
      await supabase.from('evaluations').update({
        final_score:      object.final_score,
        overall_feedback: object.overall_feedback,
        insights:         object.insights,
        turns_analysis:   object.turns_analysis,
        raw_response:     object,
      }).eq('id', existing.id);
    } else {
      await supabase.from('evaluations').insert({
        id:               crypto.randomUUID(),
        session_id,
        user_id:          user.id,
        final_score:      object.final_score,
        overall_feedback: object.overall_feedback,
        insights:         object.insights,
        turns_analysis:   object.turns_analysis,
        raw_response:     object,
      });
    }

    // ── 8. Mark session completed ─────────────────────────────────────────────
    await supabase.from('sessions').update({
      status:       'completed',
      completed_at: new Date().toISOString(),
    }).eq('id', session_id);

    res.json(object);
  } catch (error: any) {
    req.log.error({ err: error }, '[evaluate] error');
    res.status(500).json({ error: error.message });
  }
});

export default router;
