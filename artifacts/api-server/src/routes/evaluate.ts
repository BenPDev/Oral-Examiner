import { Router, Request, Response } from 'express';
import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { authenticateRequest } from '../lib/supabase-server';

const router = Router();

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
    const { data: turns } = await supabase
      .from('turns')
      .select('turn_number, transcription, question_id')
      .eq('session_id', session_id)
      .order('turn_number', { ascending: true });

    const { data: questions } = await supabase
      .from('questions')
      .select('id, question_text, ideal_answer, order_index')
      .eq('session_id', session_id)
      .order('order_index', { ascending: true });

    if (!turns || !questions || turns.length === 0) {
      res.status(400).json({ error: 'No turns found for this session' });
      return;
    }

    const combined = questions.map(q => {
      const mainTurn = turns.find(t => t.question_id === q.id);
      return {
        question:         q.question_text,
        ideal_answer:     q.ideal_answer,
        candidate_answer: mainTurn?.transcription || '[Sem resposta gravada]',
        turn_number:      q.order_index,
      };
    });

    const prompt = `Voce e um examinador senior de concurso para Delegado de Policia no Brasil.
Avalie as respostas do candidato com base nos gabaritos oficiais fornecidos.
Seja rigoroso e objetivo. Use terminologia juridica brasileira.

Dados da sessao:
${JSON.stringify(combined, null, 2)}

Avalie cada resposta comparando com o gabarito ideal. Identifique:
- Pontos fortes (teses corretas, jurisprudencia citada, fundamentacao adequada)
- Fraquezas (lacunas, imprecisoes tecnicas)
- Omissoes criticas (teses obrigatorias nao mencionadas)

Gere uma nota final de 0 a 10 e feedback geral profissional.`;

    const { object } = await generateObject({
      model: google('gemini-2.5-flash'),
      schema: evaluationSchema,
      prompt,
    });

    const { data: existing } = await supabase
      .from('evaluations')
      .select('id')
      .eq('session_id', session_id)
      .maybeSingle();

    if (existing?.id) {
      await supabase.from('evaluations').update({
        final_score: object.final_score,
        overall_feedback: object.overall_feedback,
        insights: object.insights,
        turns_analysis: object.turns_analysis,
        raw_response: object,
      }).eq('id', existing.id);
    } else {
      await supabase.from('evaluations').insert({
        id: crypto.randomUUID(),
        session_id,
        user_id: user.id,
        final_score: object.final_score,
        overall_feedback: object.overall_feedback,
        insights: object.insights,
        turns_analysis: object.turns_analysis,
        raw_response: object,
      });
    }

    await supabase.from('sessions').update({
      status: 'completed',
      completed_at: new Date().toISOString(),
    }).eq('id', session_id);

    res.json(object);
  } catch (error: any) {
    req.log.error({ err: error }, '[evaluate] error');
    res.status(500).json({ error: error.message });
  }
});

export default router;
