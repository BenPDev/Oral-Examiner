import { Router, Request, Response } from 'express';
import Groq from 'groq-sdk';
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

  if (!file || !sessionId || !questionId || !turnNumberRaw) {
    res.status(400).json({ error: 'Missing required fields' });
    return;
  }

  const turnNumber = parseInt(turnNumberRaw, 10);

  try {
    const audioBuffer = file.buffer;
    const storagePath = `${user.id}/${sessionId}/turn_${questionId}.webm`;

    await supabase.storage.from('simulations').upload(storagePath, audioBuffer, {
      contentType: 'audio/webm',
      upsert: true,
    });

    const { data: { publicUrl } } = supabase.storage.from('simulations').getPublicUrl(storagePath);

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
      turn_number: turnNumber,
      audio_url: publicUrl,
      transcription: transcription.text,
    });

    const { data: nextQuestions } = await supabase
      .from('questions')
      .select('id, question_text, topic, order_index')
      .eq('session_id', sessionId)
      .gt('order_index', turnNumber)
      .order('order_index', { ascending: true })
      .limit(1);

    const hasNext = nextQuestions && nextQuestions.length > 0;

    res.json({
      success: true,
      transcription: transcription.text,
      next_action: hasNext ? 'next_question' : 'end',
      next_question: hasNext ? nextQuestions[0] : null,
    });
  } catch (error: any) {
    req.log.error({ err: error }, '[process-turn] error');
    res.status(500).json({ error: error.message });
  }
});

export default router;
