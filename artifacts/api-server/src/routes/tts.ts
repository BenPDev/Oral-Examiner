import { Router, Request, Response } from 'express';
import textToSpeech from '@google-cloud/text-to-speech';
import { authenticateRequest } from '../lib/supabase-server';

const router = Router();

// ── GOOGLE CLOUD TTS ─────────────────────────────────────────────────────────
// Voice: pt-BR-Wavenet-C (male, deep) — the masculine WaveNet for pt-BR
// Set GOOGLE_TTS_CREDENTIALS_JSON in Replit Secrets with the full service
// account JSON content (copy-paste the downloaded .json file content).
// Free tier: 1M WaveNet characters/month, then $16/1M chars.
// ─────────────────────────────────────────────────────────────────────────────

let _googleClient: textToSpeech.TextToSpeechClient | null = null;

function getGoogleClient(): textToSpeech.TextToSpeechClient | null {
  if (_googleClient) return _googleClient;
  const raw = process.env.GOOGLE_TTS_CREDENTIALS_JSON;
  if (!raw) return null;
  try {
    const credentials = JSON.parse(raw);
    _googleClient = new textToSpeech.TextToSpeechClient({ credentials });
    return _googleClient;
  } catch {
    return null;
  }
}

/**
 * Synthesize speech with Google Cloud TTS.
 * Input can be:
 *   - Plain text: "Qual é o conceito de flagrante delito?"
 *   - SSML:       "<speak>Candidato... <break time='1s'/> explique o flagrante.</speak>"
 * Returns an MP3 Buffer ready to send as audio/mpeg.
 */
async function synthesizeGoogle(input: string): Promise<Buffer> {
  const client = getGoogleClient();
  if (!client) throw new Error('GOOGLE_TTS_CREDENTIALS_JSON not set');

  const isSSML = input.trimStart().startsWith('<speak>');

  const [response] = await client.synthesizeSpeech({
    input: isSSML ? { ssml: input } : { text: input },
    voice: {
      languageCode: 'pt-BR',
      name: 'pt-BR-Wavenet-C', // Male, deep — o "Desembargador"
      ssmlGender: 'MALE',
    },
    audioConfig: {
      audioEncoding: 'MP3',
      speakingRate: 0.88,   // Slightly slower = gravitas judicial
      pitch: -3.0,          // Lower pitch = deeper, authoritative voice
      volumeGainDb: 1.0,
      effectsProfileId: ['headphone-class-device'],
    },
  });

  if (!response.audioContent) throw new Error('Google TTS returned no audio');
  return Buffer.from(response.audioContent as Uint8Array);
}

// ── ELEVENLABS FALLBACK ───────────────────────────────────────────────────────
const ELEVENLABS_FREE_VOICE = '21m00Tcm4TlvDq8ikWAM'; // Rachel (free tier)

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

// ── SSML BUILDER FOR ARGUIÇÃO ─────────────────────────────────────────────────
/**
 * Wraps a cross-examination question in SSML for dramatic effect:
 * adds a 1s pause before and emphasizes key words.
 */
function buildArguicaoSSML(question: string): string {
  return `<speak><break time="1s"/><prosody rate="slow" pitch="-2st">${question}</prosody></speak>`;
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

  // For arguição questions, build SSML with dramatic pauses (Google TTS only)
  const googleInput = isArguicao ? buildArguicaoSSML(text) : text;

  // ── 1. Try Google Cloud TTS ──
  if (getGoogleClient()) {
    try {
      const audioBuffer = await synthesizeGoogle(googleInput);
      req.log.info({ bytes: audioBuffer.length, isArguicao }, '[tts] Google TTS success');
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', String(audioBuffer.length));
      res.setHeader('Cache-Control', 'no-store');
      res.send(audioBuffer);
      return;
    } catch (err: any) {
      req.log.warn({ err: err.message }, '[tts] Google TTS failed, trying ElevenLabs');
    }
  }

  // ── 2. Fallback: ElevenLabs ──
  const elKey = process.env.ELEVENLABS_API_KEY;
  const elVoice = process.env.ELEVENLABS_VOICE_ID;

  if (elKey) {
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
        else req.log.error('[tts] ElevenLabs free voice also failed');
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

  // ── 3. No provider available — frontend will use browser SpeechSynthesis ──
  req.log.warn('[tts] no TTS provider available');
  res.status(503).json({ error: 'No TTS provider configured' });
});

export default router;
