import { Router, Request, Response } from 'express';
import { authenticateRequest } from '../lib/supabase-server';

const router = Router();

// ElevenLabs premade voices available on free tier
const FREE_FALLBACK_VOICE_ID = '21m00Tcm4TlvDq8ikWAM'; // Rachel

async function callElevenLabs(voiceId: string, text: string, apiKey: string): Promise<globalThis.Response> {
  return fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_multilingual_v2',
        voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
      }),
    }
  );
}

router.post('/', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) {
    res.status(401).json({ error: auth.error });
    return;
  }

  const { text } = req.body;
  if (!text) {
    res.status(400).json({ error: 'Missing text' });
    return;
  }

  const apiKey = process.env.ELEVENLABS_API_KEY!;
  const configuredVoiceId = process.env.ELEVENLABS_VOICE_ID;

  try {
    let fetchRes: globalThis.Response | null = null;

    // Try configured voice first
    if (configuredVoiceId) {
      const r = await callElevenLabs(configuredVoiceId, text, apiKey);
      if (r.ok) {
        fetchRes = r;
      } else {
        const errText = await r.text();
        req.log.warn({ errText, voiceId: configuredVoiceId }, '[tts] configured voice failed, trying free fallback');
      }
    }

    // Fallback to free premade voice (Rachel)
    if (!fetchRes) {
      const r = await callElevenLabs(FREE_FALLBACK_VOICE_ID, text, apiKey);
      if (r.ok) {
        fetchRes = r;
      } else {
        const errText = await r.text();
        req.log.error({ errText }, '[tts] ElevenLabs fallback voice also failed');
        res.status(502).json({ error: 'TTS failed' });
        return;
      }
    }

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Transfer-Encoding', 'chunked');

    const reader = fetchRes.body!.getReader();
    const pump = async (): Promise<void> => {
      const { done, value } = await reader.read();
      if (done) { res.end(); return; }
      res.write(Buffer.from(value));
      await pump();
    };
    await pump();
  } catch (error: any) {
    req.log.error({ err: error }, '[tts] error');
    res.status(500).json({ error: error.message });
  }
});

export default router;
