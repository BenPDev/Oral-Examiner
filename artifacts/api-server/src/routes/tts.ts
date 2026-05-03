import { Router, Request, Response } from 'express';
import { authenticateRequest } from '../lib/supabase-server';

const router = Router();

// ── GOOGLE CLOUD TTS (REST) ───────────────────────────────────────────────────
// Uses the same GOOGLE_GENERATIVE_AI_API_KEY already configured for Gemini.
// Requires the "Cloud Text-to-Speech API" to be enabled in your GCP project:
//   console.cloud.google.com → APIs & Services → Enable → "Cloud Text-to-Speech API"
// Free tier: 1M WaveNet characters/month, then $16/1M.
// ─────────────────────────────────────────────────────────────────────────────

const GOOGLE_TTS_URL = 'https://texttospeech.googleapis.com/v1/text:synthesize';

/**
 * Wrap a cross-examination question in SSML for dramatic judicial effect:
 * 1-second pause before speaking, slower rate, lower pitch.
 */
function buildArguicaoSSML(question: string): string {
  const escaped = question
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return `<speak><break time="1200ms"/><prosody rate="x-slow" pitch="-4st" volume="loud">${escaped}</prosody></speak>`;
}

async function synthesizeGoogleTTS(input: string): Promise<Buffer> {
  const apiKey = process.env.GOOGLE_TTS_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) throw new Error('GOOGLE_TTS_API_KEY not configured');

  const isSSML = input.trimStart().startsWith('<speak>');

  const body = {
    input: isSSML ? { ssml: input } : { text: input },
    voice: {
      languageCode: 'pt-BR',
      name: 'pt-BR-Neural2-B', // Male Neural2 — highest quality, most natural for pt-BR
      ssmlGender: 'MALE',
    },
    audioConfig: {
      audioEncoding: 'MP3',
      speakingRate: 0.86,   // Cadência pausada de banca examinadora
      pitch: -2.0,          // Ligeiramente mais grave — autoridade sem exagero
      volumeGainDb: 1.5,
      effectsProfileId: ['headphone-class-device'],
    },
  };

  const res = await fetch(`${GOOGLE_TTS_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google TTS ${res.status}: ${errText}`);
  }

  const data = await res.json() as { audioContent: string };
  return Buffer.from(data.audioContent, 'base64');
}

// ── ELEVENLABS FALLBACK ───────────────────────────────────────────────────────
const ELEVENLABS_FREE_VOICE = '21m00Tcm4TlvDq8ikWAM'; // Rachel

async function callElevenLabs(voiceId: string, text: string, apiKey: string): Promise<globalThis.Response> {
  return fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      model_id: 'eleven_multilingual_v2',
      voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
    }),
  });
}

// ── ROUTE ─────────────────────────────────────────────────────────────────────
router.post('/', async (req: Request, res: Response) => {
  const auth = await authenticateRequest(req.headers.authorization);
  if (auth.error) {
    res.status(401).json({ error: auth.error });
    return;
  }

  const { text, isArguicao } = req.body;
  if (!text || typeof text !== 'string') {
    res.status(400).json({ error: 'Missing text' });
    return;
  }

  // Arguição gets SSML for dramatic judicial effect
  const googleInput = isArguicao ? buildArguicaoSSML(text) : text;

  // ── 1. Google Cloud TTS (primary) ──
  try {
    const audioBuffer = await synthesizeGoogleTTS(googleInput);
    req.log.info({ bytes: audioBuffer.length, isArguicao }, '[tts] Google TTS ok');
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', String(audioBuffer.length));
    res.setHeader('Cache-Control', 'no-store');
    res.send(audioBuffer);
    return;
  } catch (err: any) {
    req.log.warn({ err: err.message }, '[tts] Google TTS failed, trying ElevenLabs');
  }

  // ── 2. ElevenLabs fallback ──
  const elKey = process.env.ELEVENLABS_API_KEY;
  if (elKey) {
    const elVoice = process.env.ELEVENLABS_VOICE_ID;
    try {
      let fetchRes: globalThis.Response | null = null;

      if (elVoice) {
        const r = await callElevenLabs(elVoice, text, elKey);
        if (r.ok) fetchRes = r;
        else req.log.warn({ voiceId: elVoice }, '[tts] ElevenLabs configured voice failed');
      }

      if (!fetchRes) {
        const r = await callElevenLabs(ELEVENLABS_FREE_VOICE, text, elKey);
        if (r.ok) fetchRes = r;
        else req.log.warn('[tts] ElevenLabs free voice also failed');
      }

      if (fetchRes) {
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Transfer-Encoding', 'chunked');
        const reader = fetchRes.body!.getReader();
        const pump = async (): Promise<void> => {
          const { done, value } = await reader.read();
          if (done) { res.end(); return; }
          res.write(Buffer.from(value));
          return pump();
        };
        await pump();
        return;
      }
    } catch (err: any) {
      req.log.warn({ err: err.message }, '[tts] ElevenLabs error');
    }
  }

  // ── 3. No provider worked — frontend falls back to browser SpeechSynthesis ──
  req.log.warn('[tts] all TTS providers unavailable');
  res.status(503).json({ error: 'TTS unavailable' });
});

export default router;
