import { Router, Request, Response } from 'express';
import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { authenticateRequest, createServiceClient } from '../lib/supabase-server';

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
    turn_number:             z.number(),
    question_text:           z.string(),
    topic:                   z.string(),
    score:                   z.number().min(0).max(10),
    argumentation_structure: z.string(),
    feedback:                z.string(),
    key_points_hit:          z.array(z.string()),
    key_points_missed:       z.array(z.string()),
    doctrine_references:     z.array(z.string()),
  })),
  study_agenda: z.array(z.object({
    priority:    z.enum(['alta', 'media', 'baixa']),
    topico:      z.string(),
    descricao:   z.string(),
    referencias: z.array(z.string()),
  })),
});

// ── Types ─────────────────────────────────────────────────────────────────────

interface CombinedQuestion {
  turn_number:       number;
  question:          string;
  ideal_answer:      string;
  candidate_answer:  string;
  required_keywords?: string[];
}

// ── Shared instructions appended to every prompt ──────────────────────────────

const SCHEMA_INSTRUCTIONS = `
Para cada questão (turns_analysis), inclua obrigatoriamente:
- topic: subtópico jurídico da questão (ex: "Crimes contra a vida", "Prisão preventiva") — máx 50 caracteres
- argumentation_structure: avaliação concisa (1-2 frases) da estrutura argumentativa do candidato — como ele organizou o raciocínio, independentemente do conteúdo
- key_points_hit: array com os pontos jurídicos corretos que o candidato mencionou
- key_points_missed: array com os pontos jurídicos que o candidato deveria ter mencionado mas omitiu
- doctrine_references: array de referências específicas de estudo (ex: "Art. 121 §2º CP", "Súmula 711 STF", "STJ HC 123.456", "Nelson Hungria - Comentários ao Código Penal")

No campo study_agenda, gere de 2 a 5 itens priorizados de estudo com base nas omissões identificadas:
- priority: "alta" (omissão crítica ou nota < 5), "media" (nota 5-7 com lacunas), "baixa" (nota ≥ 7 mas com pontos de melhoria)
- topico: nome do tópico jurídico a estudar
- descricao: explicação objetiva do que estudar e por quê (2-3 frases)
- referencias: 2-4 referências específicas (artigos de lei, súmulas, doutrinas)

Retorne o JSON estritamente no schema especificado, sem campos extras, em português.`;

// ── Prompt builders ───────────────────────────────────────────────────────────

function buildAiPrompt(combined: CombinedQuestion[]): string {
  return `Você é um examinador sênior de concurso para Delegado de Polícia no Brasil.
Avalie as respostas do candidato com base nos gabaritos fornecidos.
Seja rigoroso e objetivo. Use terminologia jurídica brasileira.

Dados da sessão:
${JSON.stringify(combined, null, 2)}

Critérios de avaliação:
- Compare cada resposta com o gabarito ideal
- Avalie fundamentação jurídica, citação de legislação e jurisprudência
- Identifique teses corretas, lacunas e omissões críticas
- Gere nota final 0-10 e feedback geral profissional

${SCHEMA_INSTRUCTIONS}`;
}

function buildCuratedPrompt(combined: CombinedQuestion[]): string {
  const questionsBlock = combined.map(q => ({
    turn_number:           q.turn_number,
    question:              q.question,
    gabarito_oficial:      q.ideal_answer,
    conceitos_obrigatorios: q.required_keywords ?? [],
    resposta_do_candidato: q.candidate_answer,
  }));

  return `Você é um examinador sênior de concurso para Delegado de Polícia no Brasil.

Esta sessão utilizou questões curadas com gabaritos oficiais elaborados por especialistas.
Trate o gabarito como verdade absoluta — não flexibilize os critérios de avaliação.

Critérios de avaliação:
1. Gabarito oficial como referência principal — compare rigorosamente
2. Conceitos obrigatórios (conceitos_obrigatorios): cada item não mencionado vai para key_points_missed; cada um corretamente abordado vai para key_points_hit
3. Qualidade da fundamentação: citação de artigos, princípios, jurisprudência
4. Penalize omissões de conceitos obrigatórios com rigor máximo

Dados da sessão:
${JSON.stringify(questionsBlock, null, 2)}

${SCHEMA_INSTRUCTIONS}`;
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
    // ── 1. Session metadata (mode detection) ──────────────────────────────────
    const { data: sessionRow, error: sessionErr } = await supabase
      .from('sessions')
      .select('discipline')
      .eq('id', session_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (sessionErr) throw sessionErr;
    if (!sessionRow) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    const isCurated = !!sessionRow.discipline;

    // ── 2. Load turns + questions ─────────────────────────────────────────────
    const [{ data: turns }, { data: questions }] = await Promise.all([
      supabase
        .from('turns')
        .select('turn_number, transcription, question_id')
        .eq('session_id', session_id)
        .order('turn_number', { ascending: true }),
      supabase
        .from('questions')
        .select('id, question_text, ideal_answer, order_index, bank_question_id')
        .eq('session_id', session_id)
        .order('order_index', { ascending: true }),
    ]);

    if (!turns || !questions || turns.length === 0) {
      res.status(400).json({ error: 'No turns found for this session' });
      return;
    }

    // ── 3. Fetch keywords for curated sessions ────────────────────────────────
    let keywordsMap = new Map<string, string[]>();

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

    // ── 4. Build combined payload ─────────────────────────────────────────────
    const combined: CombinedQuestion[] = questions.map(q => {
      const turn = turns.find(t => t.question_id === q.id);
      const entry: CombinedQuestion = {
        turn_number:     q.order_index,
        question:        q.question_text,
        ideal_answer:    q.ideal_answer,
        candidate_answer: turn?.transcription || '[Sem resposta gravada]',
      };
      if (isCurated && q.bank_question_id) {
        const kws = keywordsMap.get(q.bank_question_id) ?? [];
        if (kws.length > 0) entry.required_keywords = kws;
      }
      return entry;
    });

    // ── 5. Generate evaluation ────────────────────────────────────────────────
    const prompt = isCurated ? buildCuratedPrompt(combined) : buildAiPrompt(combined);

    req.log.info({ session_id, isCurated, questions: combined.length }, '[evaluate] generating');

    const { object } = await generateObject({
      model: google('gemini-2.5-flash'),
      schema: evaluationSchema,
      prompt,
    });

    // ── 6. Persist (service role bypasses RLS/FK user sync issues) ───────────
    const svc = createServiceClient();

    const { data: existing } = await svc
      .from('evaluations')
      .select('id')
      .eq('session_id', session_id)
      .eq('user_id', user.id)
      .maybeSingle();

    const evalPayload = {
      final_score:      object.final_score,
      overall_feedback: object.overall_feedback,
      insights:         object.insights,
      turns_analysis:   object.turns_analysis,
      raw_response:     object,           // study_agenda lives here
    };

    if (existing?.id) {
      const { error: updateErr } = await svc
        .from('evaluations')
        .update(evalPayload)
        .eq('id', existing.id);
      if (updateErr) {
        req.log.error({ err: updateErr, session_id }, '[evaluate] failed to update evaluation');
        throw updateErr;
      }
    } else {
      const { error: insertErr } = await svc
        .from('evaluations')
        .insert({
          id:         crypto.randomUUID(),
          session_id,
          user_id:    user.id,
          ...evalPayload,
        });
      if (insertErr) {
        req.log.error({ err: insertErr, session_id }, '[evaluate] failed to insert evaluation');
        throw insertErr;
      }
    }

    const { error: statusErr } = await svc
      .from('sessions')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('id', session_id);
    if (statusErr) {
      req.log.warn({ err: statusErr, session_id }, '[evaluate] failed to update session status');
      // non-fatal: report is still saved, just status wasn't updated
    }

    req.log.info({ session_id, final_score: object.final_score }, '[evaluate] persisted successfully');
    res.json(object);
  } catch (error: any) {
    req.log.error({ err: error }, '[evaluate] error');
    res.status(500).json({ error: error.message });
  }
});

export default router;
