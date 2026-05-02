import { Router, Request, Response } from 'express';
import Groq from 'groq-sdk';
import { generateText } from 'ai';
import { google } from '@ai-sdk/google';
import { authenticateRequest } from '../lib/supabase-server';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) {
    res.status(401).json({ error: auth.error });
    return;
  }
  const { user, supabase } = auth;

  const file = req.file;
  const sessionId = req.body.session_id as string | undefined;
  const questionId = req.body.question_id as string | undefined;
  const turnNumberRaw = req.body.turn_number as string | undefined;
  const arguicaoMode = req.body.arguicao_mode === 'true';
  const isArguicao = req.body.is_arguicao === 'true';

  if (!file || !sessionId || !questionId || !turnNumberRaw) {
    res.status(400).json({ error: 'Missing required fields' });
    return;
  }

  const turnNumber = parseInt(turnNumberRaw, 10);
  // Arguição turns are stored with offset 1000 to avoid turn_number collisions
  const storedTurnNumber = isArguicao ? turnNumber + 1000 : turnNumber;

  try {
    const audioBuffer = file.buffer;
    const suffix = isArguicao ? '_arguicao' : '';
    const storagePath = `${user.id}/${sessionId}/turn_${questionId}${suffix}.webm`;

    // Derive the public URL synchronously (no upload needed to compute it)
    const { data: { publicUrl } } = supabase.storage.from('simulations').getPublicUrl(storagePath);

    // Fire storage upload in background — don't block transcription on it
    supabase.storage.from('simulations').upload(storagePath, audioBuffer, {
      contentType: 'audio/webm',
      upsert: true,
    }).catch(err => req.log.warn({ err }, '[process-turn] background storage upload failed'));

    // Start Whisper immediately without waiting for upload
    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const audioFile = new File([new Uint8Array(audioBuffer)], 'response.webm', { type: 'audio/webm' });

    const transcription = await groq.audio.transcriptions.create({
      model: 'whisper-large-v3-turbo',
      file: audioFile,
      language: 'pt',
      response_format: 'json',
      temperature: 0.0,
      prompt: 'Delegado, processo penal, direito penal, CPP, CP, legislacao brasileira',
    });

    await supabase.from('turns').insert({
      session_id: sessionId,
      question_id: questionId,
      user_id: user.id,
      turn_number: storedTurnNumber,
      audio_url: publicUrl,
      transcription: transcription.text,
    });

    // Determine next action using the original (non-offset) turn number
    const { data: nextQuestions } = await supabase
      .from('questions')
      .select('id, question_text, topic, order_index')
      .eq('session_id', sessionId)
      .gt('order_index', turnNumber)
      .order('order_index', { ascending: true })
      .limit(1);

    const hasNext = nextQuestions && nextQuestions.length > 0;
    const nextAction = hasNext ? 'next_question' : 'end';

    // Generate arguição cross-examination question for main turns (not arguição turns themselves)
    if (arguicaoMode && !isArguicao && transcription.text.trim().length > 20) {
      const { data: questionData } = await supabase
        .from('questions')
        .select('question_text, ideal_answer')
        .eq('id', questionId)
        .single();

      if (questionData) {
        try {
          const { text: arguicaoQuestion } = await generateText({
            model: google('gemini-2.5-flash-lite'),
            prompt: `Você é um examinador rigoroso de banca de concurso para Delegado de Polícia no Brasil.

O candidato acabou de responder à seguinte questão:
QUESTÃO: ${questionData.question_text}

RESPOSTA DO CANDIDATO: ${transcription.text}

GABARITO ESPERADO (referência interna - não divulgar): ${questionData.ideal_answer}

Formule UMA pergunta de arguição (follow-up) curta e direta, em tom formal de banca examinadora. A pergunta deve:
- Questionar uma inconsistência ou imprecisão na resposta do candidato, OU
- Explorar uma omissão jurídica importante que o candidato não mencionou, OU
- Aprofundar tecnicamente um ponto que foi mencionado de forma superficial

A pergunta deve ter no máximo 2 frases. Responda apenas com a pergunta, sem introdução.`,
          });

          req.log.info({ turnNumber }, '[process-turn] arguição question generated');

          return res.json({
            success: true,
            transcription: transcription.text,
            next_action: nextAction,
            arguicao_question: arguicaoQuestion.trim(),
          });
        } catch (arguicaoErr) {
          req.log.warn({ err: arguicaoErr }, '[process-turn] arguição generation failed, skipping');
        }
      }
    }

    res.json({
      success: true,
      transcription: transcription.text,
      next_action: nextAction,
      next_question: hasNext ? nextQuestions[0] : null,
    });
  } catch (error: any) {
    req.log.error({ err: error }, '[process-turn] error');
    res.status(500).json({ error: error.message });
  }
});

export default router;
