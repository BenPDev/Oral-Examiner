SIMULATOR\_REBUILD\_GUIDE.md  
Guia Definitivo: Simulador de Prova Oral — Sistema de Sessão  
Para qualquer IA ou desenvolvedor que for (re)implementar este sistema: Leia este documento INTEIRO antes de escrever uma única linha de código. Cada seção existe para evitar erros reais que já destruíram uma implementação anterior.

0\. O Que É Este Sistema e a Jornada do Candidato  
O Simulador de Prova Oral simula uma banca examinadora real de concurso para Delegado de Polícia. O princípio central é Fricção Zero: nenhuma tela de loading deve interromper o candidato durante a execução da prova. A interface transmite sobriedade de tribunal mesclada com modernidade de alta performance ("Cinematic Bureaucracy").

Jornada completa (4 fases)  
FASE 1 — Portal de Entrada (/login)

Tela minimalista focada em autoridade e segurança  
Transição suave (Framer Motion) para o Dashboard após autenticação  
FASE 2 — Configuração da Sessão (/session/new)

Cards interativos para escolha de Tema, Dificuldade e Quantidade de Perguntas  
Ao clicar "Iniciar Simulação": chama POST /api/session-start  
O LLM gera o bloco completo de perguntas de uma só vez (sem latência entre turnos)  
Transição: tela escurece, navegação para /session/:id  
FASE 3 — Loop de Prova Oral (/session/:id) — o core do sistema

Ciclo por pergunta: LENDO → GRAVANDO → ENVIANDO → LENDO (próxima)  
Sem botões "Próximo" ou "Voltar" que quebrem o fluxo mental do candidato  
Detalhes de cada estado: ver Seção 8  
FASE 4 — Tela de Processamento → Relatório (/session/:id/report)

Ao enviar a última resposta, o usuário vai para uma tela de processamento analítico  
Objetivo: criar expectativa e valor percebido  
A IA avalia todas as respostas contra os gabaritos e gera o relatório  
Detalhes: ver Seção 9  
1\. Stack Obrigatória  
Camada	Tecnologia	Por quê  
Frontend	React 19 \+ Vite \+ TypeScript	SPA rápida com HMR  
Estilo	Tailwind CSS v4	Utility-first, sem conflitos  
Backend	Vercel Serverless Functions (/api/\*.ts)	Sem Express. Sem servidor separado.  
Banco	Supabase (PostgreSQL \+ Auth \+ Storage)	RLS nativa, Auth integrado  
IA Geração/Avaliação	@ai-sdk/google \+ generateObject	Structured JSON output garantido  
STT	groq-sdk \+ whisper-large-v3-turbo	Mais rápido e preciso para pt-BR  
TTS	ElevenLabs (REST fetch direto)	Alta qualidade, sem SDK que quebra em Edge  
NUNCA use  
Proibido	Motivo  
express / servidor Node separado	Não funciona no Vercel. Não combina com Vite proxy.  
multer	Não funciona em Edge Runtime. Usar req.formData() nativo.  
@google/generative-ai (SDK direto)	Crasha no Vercel Edge. Usar APENAS @ai-sdk/google.  
Variáveis secretas com prefixo VITE\_	VITE\_ expõe ao browser.  
IA gerando UUIDs	O modelo alucina chars inválidos. Usar crypto.randomUUID() sempre.  
@elevenlabs/elevenlabs-js (SDK)	Não funciona em Edge Runtime. Usar fetch REST direto.  
2\. Variáveis de Ambiente  
Criar .env.local na raiz do projeto (nunca commitar):

\# Supabase (expostas ao browser)  
VITE\_SUPABASE\_URL=https://seu-projeto.supabase.co  
VITE\_SUPABASE\_ANON\_KEY=eyJ...

\# Supabase (apenas servidor \- SEM prefixo VITE\_)  
SUPABASE\_SERVICE\_ROLE\_KEY=eyJ...

\# IA (apenas servidor)  
GOOGLE\_GENERATIVE\_AI\_API\_KEY=AIza...  
GROQ\_API\_KEY=gsk\_...  
ELEVENLABS\_API\_KEY=sk\_...  
ELEVENLABS\_VOICE\_ID=id\_da\_voz\_escolhida  
3\. Schema do Banco de Dados  
Execute este SQL no Supabase antes de qualquer código:

\-- TABELAS  
CREATE TABLE public.users (  
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,  
  email TEXT NOT NULL,  
  full\_name TEXT,  
  plan\_tier TEXT NOT NULL DEFAULT 'free'  
    CHECK (plan\_tier IN ('free', 'base', 'core', 'premium')),  
  created\_at TIMESTAMPTZ NOT NULL DEFAULT now()  
);

CREATE TABLE public.sessions (  
  id UUID PRIMARY KEY DEFAULT gen\_random\_uuid(),  
  user\_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,  
  subject TEXT NOT NULL,  
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Padrao', 'Dificil', 'Banca Real')),  
  questions\_count INTEGER NOT NULL DEFAULT 4 CHECK (questions\_count BETWEEN 1 AND 15),  
  status TEXT NOT NULL DEFAULT 'in\_progress'  
    CHECK (status IN ('in\_progress', 'completed', 'cancelled')),  
  created\_at TIMESTAMPTZ NOT NULL DEFAULT now(),  
  completed\_at TIMESTAMPTZ  
);

CREATE TABLE public.questions (  
  id UUID PRIMARY KEY DEFAULT gen\_random\_uuid(),  
  session\_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,  
  user\_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,  
  question\_text TEXT NOT NULL,  
  ideal\_answer TEXT NOT NULL,  
  topic TEXT NOT NULL,  
  difficulty TEXT NOT NULL,  
  order\_index INTEGER NOT NULL,  
  created\_at TIMESTAMPTZ NOT NULL DEFAULT now(),  
  UNIQUE(session\_id, order\_index)  
);

CREATE TABLE public.turns (  
  id UUID PRIMARY KEY DEFAULT gen\_random\_uuid(),  
  session\_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,  
  question\_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,  
  user\_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,  
  turn\_number INTEGER NOT NULL,  
  audio\_url TEXT,  
  transcription TEXT,  
  created\_at TIMESTAMPTZ NOT NULL DEFAULT now(),  
  UNIQUE(session\_id, turn\_number)  
);

CREATE TABLE public.evaluations (  
  id UUID PRIMARY KEY DEFAULT gen\_random\_uuid(),  
  session\_id UUID NOT NULL UNIQUE REFERENCES public.sessions(id) ON DELETE CASCADE,  
  user\_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,  
  final\_score NUMERIC(5,2) NOT NULL,  
  overall\_feedback TEXT NOT NULL,  
  insights JSONB NOT NULL DEFAULT '\[\]',  
  turns\_analysis JSONB NOT NULL DEFAULT '\[\]',  
  raw\_response JSONB,  
  created\_at TIMESTAMPTZ NOT NULL DEFAULT now()  
);

\-- RLS  
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;  
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;  
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;  
ALTER TABLE public.turns ENABLE ROW LEVEL SECURITY;  
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users\_all\_own" ON public.users FOR ALL USING (auth.uid() \= id) WITH CHECK (auth.uid() \= id);  
CREATE POLICY "sessions\_all\_own" ON public.sessions FOR ALL USING (auth.uid() \= user\_id) WITH CHECK (auth.uid() \= user\_id);  
CREATE POLICY "questions\_all\_own" ON public.questions FOR ALL USING (auth.uid() \= user\_id) WITH CHECK (auth.uid() \= user\_id);  
CREATE POLICY "turns\_all\_own" ON public.turns FOR ALL USING (auth.uid() \= user\_id) WITH CHECK (auth.uid() \= user\_id);  
CREATE POLICY "evaluations\_all\_own" ON public.evaluations FOR ALL USING (auth.uid() \= user\_id) WITH CHECK (auth.uid() \= user\_id);

\-- TRIGGER: Auto-criar perfil  
CREATE OR REPLACE FUNCTION public.handle\_new\_user()  
RETURNS TRIGGER AS $$  
BEGIN  
  INSERT INTO public.users (id, email)  
  VALUES (NEW.id, NEW.email)  
  ON CONFLICT (id) DO NOTHING;  
  RETURN NEW;  
END;  
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on\_auth\_user\_created  
  AFTER INSERT ON auth.users  
  FOR EACH ROW EXECUTE FUNCTION public.handle\_new\_user();

\-- STORAGE  
INSERT INTO storage.buckets (id, name, public) VALUES ('simulations', 'simulations', false);  
CREATE POLICY "simulations\_upload" ON storage.objects FOR INSERT  
  WITH CHECK (bucket\_id \= 'simulations' AND auth.uid()::text \= (storage.foldername(name))\[1\]);  
CREATE POLICY "simulations\_read" ON storage.objects FOR SELECT  
  USING (bucket\_id \= 'simulations' AND auth.uid()::text \= (storage.foldername(name))\[1\]);

\-- INDICES  
CREATE INDEX idx\_sessions\_user\_id ON public.sessions(user\_id);  
CREATE INDEX idx\_questions\_session\_id ON public.questions(session\_id);  
CREATE INDEX idx\_turns\_session\_id ON public.turns(session\_id);  
CREATE INDEX idx\_evaluations\_session\_id ON public.evaluations(session\_id);  
4\. Middleware de Autenticação  
// src/lib/auth-middleware.ts  
import { createClient } from '@supabase/supabase-js';

export async function authenticateRequest(req: Request) {  
  const authHeader \= req.headers.get('Authorization');  
  if (\!authHeader?.startsWith('Bearer ')) {  
    return { error: new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 }) };  
  }

  const token \= authHeader.split(' ')\[1\];  
  const supabase \= createClient(  
    process.env.VITE\_SUPABASE\_URL\!,  
    process.env.VITE\_SUPABASE\_ANON\_KEY\!,  
    { global: { headers: { Authorization: \`Bearer ${token}\` } } }  
  );

  const { data: { user }, error } \= await supabase.auth.getUser(token);  
  if (error || \!user) {  
    return { error: new Response(JSON.stringify({ error: 'Invalid token' }), { status: 401 }) };  
  }

  return { user, supabase };  
}  
5\. API: POST /api/session-start  
Request:

{ "subject": "Direito Penal", "difficulty": "Dificil", "questionsCount": 4 }  
Header: Authorization: Bearer \<token\>

Response:

{  
  "session\_id": "uuid",  
  "questions": \[{ "id": "uuid", "question\_text": "...", "topic": "...", "order\_index": 1 }\],  
  "total": 4  
}  
ideal\_answer NUNCA é retornado ao frontend.

// api/session-start.ts  
import { generateObject } from 'ai';  
import { google } from '@ai-sdk/google';  
import { z } from 'zod';  
import { authenticateRequest } from '../src/lib/auth-middleware';

export const runtime \= 'edge';

const questionBankSchema \= z.object({  
  questions: z.array(z.object({  
    question\_text: z.string(),  
    ideal\_answer: z.string(),  
    topic: z.string(),  
    difficulty: z.enum(\['facil', 'medio', 'dificil'\]),  
  }))  
});

export default async function handler(req: Request): Promise\<Response\> {  
  if (req.method \!== 'POST') return new Response('Method Not Allowed', { status: 405 });

  const auth \= await authenticateRequest(req);  
  if (auth.error) return auth.error;  
  const { user, supabase } \= auth;

  const { subject, difficulty, questionsCount \= 4 } \= await req.json();  
  if (\!subject || \!difficulty) {  
    return new Response(JSON.stringify({ error: 'Missing subject or difficulty' }), { status: 400 });  
  }

  try {  
    const { object } \= await generateObject({  
      model: google('gemini-3-flash'),  
      schema: questionBankSchema,  
      prompt: \`Voce e um examinador de concurso para Delegado de Policia.  
Gere ${questionsCount} questoes de prova oral sobre: "${subject}".  
Dificuldade: ${difficulty}.  
Cada questao deve ter uma resposta-modelo (ideal\_answer) completa baseada na legislacao brasileira.  
As questoes NAO devem se repetir.\`,  
    });

    const { data: session, error: sessionError } \= await supabase  
      .from('sessions')  
      .insert({ user\_id: user.id, subject, difficulty, questions\_count: object.questions.length })  
      .select()  
      .single();

    if (sessionError) throw sessionError;

    // IDs SEMPRE gerados no servidor — NUNCA pela IA  
    const questionsToInsert \= object.questions.map((q, idx) \=\> ({  
      id: crypto.randomUUID(),  
      session\_id: session.id,  
      user\_id: user.id,  
      question\_text: q.question\_text,  
      ideal\_answer: q.ideal\_answer,  
      topic: q.topic,  
      difficulty: q.difficulty,  
      order\_index: idx \+ 1,  
    }));

    const { error: questionsError } \= await supabase.from('questions').insert(questionsToInsert);  
    if (questionsError) throw questionsError;

    return new Response(JSON.stringify({  
      session\_id: session.id,  
      questions: questionsToInsert.map(q \=\> ({  
        id: q.id,  
        question\_text: q.question\_text,  
        topic: q.topic,  
        order\_index: q.order\_index,  
      })),  
      total: questionsToInsert.length,  
    }), { headers: { 'Content-Type': 'application/json' } });

  } catch (error: any) {  
    console.error('\[session-start\]', error);  
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });  
  }  
}  
6\. API: POST /api/tts  
// api/tts.ts  
import { authenticateRequest } from '../src/lib/auth-middleware';

export const runtime \= 'edge';

export default async function handler(req: Request): Promise\<Response\> {  
  if (req.method \!== 'POST') return new Response('Method Not Allowed', { status: 405 });

  const auth \= await authenticateRequest(req);  
  if (auth.error) return auth.error;

  const { text } \= await req.json();  
  if (\!text) return new Response(JSON.stringify({ error: 'Missing text' }), { status: 400 });

  const res \= await fetch(  
    \`https://api.elevenlabs.io/v1/text-to-speech/${process.env.ELEVENLABS\_VOICE\_ID}/stream\`,  
    {  
      method: 'POST',  
      headers: {  
        'xi-api-key': process.env.ELEVENLABS\_API\_KEY\!,  
        'Content-Type': 'application/json',  
      },  
      body: JSON.stringify({  
        text,  
        model\_id: 'eleven\_multilingual\_v2',  
        voice\_settings: { stability: 0.5, similarity\_boost: 0.8, style: 0.3, use\_speaker\_boost: true },  
      }),  
    }  
  );

  if (\!res.ok) {  
    console.error('\[tts\] ElevenLabs error:', await res.text());  
    return new Response(JSON.stringify({ error: 'TTS failed' }), { status: 502 });  
  }

  return new Response(res.body, {  
    headers: { 'Content-Type': 'audio/mpeg', 'Transfer-Encoding': 'chunked' },  
  });  
}  
7\. API: POST /api/process-turn  
Pitfall CRITICO do FormData  
Quando o browser envia um FormData com arquivo de audio, o Content-Type conta com um boundary gerado automaticamente: Content-Type: multipart/form-data; boundary=----WebKitFormBoundaryXYZ

Se voce definir Content-Type manualmente no fetch, o boundary some e o servidor nao consegue parsear o body. Nunca defina Content-Type em requisicoes FormData.

// api/process-turn.ts  
import Groq from 'groq-sdk';  
import { authenticateRequest } from '../src/lib/auth-middleware';

export const runtime \= 'edge';

export default async function handler(req: Request): Promise\<Response\> {  
  if (req.method \!== 'POST') return new Response('Method Not Allowed', { status: 405 });

  const auth \= await authenticateRequest(req);  
  if (auth.error) return auth.error;  
  const { user, supabase } \= auth;

  let formData: FormData;  
  try {  
    formData \= await req.formData();  
  } catch (err: any) {  
    console.error('\[process-turn\] FormData error:', err.message);  
    return new Response(JSON.stringify({ error: \`Invalid FormData: ${err.message}\` }), { status: 400 });  
  }

  const file \= formData.get('file') as File | null;  
  const sessionId \= formData.get('session\_id') as string | null;  
  const questionId \= formData.get('question\_id') as string | null;  
  const turnNumberRaw \= formData.get('turn\_number') as string | null;

  if (\!file || \!sessionId || \!questionId || \!turnNumberRaw) {  
    return new Response(JSON.stringify({ error: 'Missing required fields' }), { status: 400 });  
  }

  const turnNumber \= parseInt(turnNumberRaw, 10);

  try {  
    const audioBuffer \= await file.arrayBuffer();  
    const storagePath \= \`${user.id}/${sessionId}/turn\_${questionId}.webm\`;

    await supabase.storage.from('simulations').upload(storagePath, audioBuffer, {  
      contentType: 'audio/webm', upsert: true,  
    });

    const { data: { publicUrl } } \= supabase.storage.from('simulations').getPublicUrl(storagePath);

    const groq \= new Groq({ apiKey: process.env.GROQ\_API\_KEY });  
    const transcription \= await groq.audio.transcriptions.create({  
      model: 'whisper-large-v3-turbo',  
      file: file,  
      language: 'pt',  
      response\_format: 'json',  
      temperature: 0.0,  
      prompt: 'Delegado, processo penal, direito penal, CPP, CP, legislacao brasileira',  
    });

    await supabase.from('turns').insert({  
      session\_id: sessionId,  
      question\_id: questionId,  
      user\_id: user.id,  
      turn\_number: turnNumber,  
      audio\_url: publicUrl,  
      transcription: transcription.text,  
    });

    const { data: nextQuestions } \= await supabase  
      .from('questions')  
      .select('id, question\_text, topic, order\_index')  
      .eq('session\_id', sessionId)  
      .gt('order\_index', turnNumber)  
      .order('order\_index', { ascending: true })  
      .limit(1);

    const hasNext \= nextQuestions && nextQuestions.length \> 0;

    return new Response(JSON.stringify({  
      success: true,  
      transcription: transcription.text,  
      next\_action: hasNext ? 'next\_question' : 'end',  
      next\_question: hasNext ? nextQuestions\[0\] : null,  
    }), { headers: { 'Content-Type': 'application/json' } });

  } catch (error: any) {  
    console.error('\[process-turn\]', error);  
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });  
  }  
}  
8\. Frontend: Session.tsx  
Estados Oficiais do Componente  
Estado	Nome interno	Comportamento UX  
Ouvindo/Lendo	LENDO	Texto da pergunta aparece com efeito text reveal. TTS narra em voz alta. Visualizador de áudio sutil indica o "Desembargador" falando.  
Gravando	GRAVANDO	Início automático assim que o TTS termina (ou clique manual). Círculo pulsante VERMELHO (\#E63946) ativo. Countdown de 3 minutos visível.  
Enviando	ENVIANDO	Usuário clica "Concluir Resposta" ou tempo esgota. Áudio enviado ao backend. Transição instantânea para próxima pergunta — sem interrupção visual perceptível.  
IMPORTANTE: O nome correto do estado de escuta/leitura é LENDO. O UX\_SIMULATOR\_FLOW.md referenciava listening como nome interno, mas o código usa LENDO. Nunca use OUVINDO — esse nome não existe na máquina de estados.

Pitfall CRITICO: Closures no React  
O MediaRecorder dispara callbacks (onDataAvailable, onStop) de forma assincrona. Se voce usar submitTurn diretamente dentro do onstop, ele usa a versao "congelada" da funcao — sem as perguntas carregadas. Solucao: ref sincronizada.

// src/pages/Session.tsx  
import { useState, useEffect, useRef, useCallback } from 'react';  
import { useNavigate, useLocation } from 'react-router-dom';  
import { useAuth } from '../contexts/AuthContext';

type SessionState \= 'LENDO' | 'GRAVANDO' | 'ENVIANDO';

interface Question {  
  id: string;  
  question\_text: string;  
  topic: string;  
  order\_index: number;  
}

const TIME\_PER\_QUESTION \= 180;

async function speakQuestion(text: string, token?: string): Promise\<void\> {  
  try {  
    const res \= await fetch('/api/tts', {  
      method: 'POST',  
      headers: {  
        'Content-Type': 'application/json',  
        ...(token ? { Authorization: \`Bearer ${token}\` } : {}),  
      },  
      body: JSON.stringify({ text }),  
    });  
    if (\!res.ok) throw new Error('TTS failed');  
    const blob \= await res.blob();  
    const url \= URL.createObjectURL(blob);  
    await new Promise\<void\>((resolve) \=\> {  
      const audio \= new Audio(url);  
      audio.onended \= () \=\> { URL.revokeObjectURL(url); resolve(); };  
      audio.onerror \= () \=\> { URL.revokeObjectURL(url); resolve(); };  
      audio.play().catch(() \=\> resolve());  
    });  
  } catch {  
    // Fallback robótico mas funcional  
    await new Promise\<void\>((resolve) \=\> {  
      const utterance \= new SpeechSynthesisUtterance(text);  
      utterance.lang \= 'pt-BR';  
      utterance.onend \= () \=\> resolve();  
      utterance.onerror \= () \=\> resolve();  
      window.speechSynthesis.speak(utterance);  
    });  
  }  
}

export default function Session() {  
  const navigate \= useNavigate();  
  const location \= useLocation();  
  const { session } \= useAuth();

  const { sessionId, questions: initialQuestions } \= location.state as {  
    sessionId: string;  
    questions: Question\[\];  
  };

  const \[state, setState\] \= useState\<SessionState\>('LENDO');  
  const \[currentIndex, setCurrentIndex\] \= useState(0);  
  const \[questions\] \= useState\<Question\[\]\>(initialQuestions);  
  const \[timeLeft, setTimeLeft\] \= useState(TIME\_PER\_QUESTION);  
  const \[error, setError\] \= useState\<string | null\>(null);

  const mediaRecorderRef \= useRef\<MediaRecorder | null\>(null);  
  const audioChunksRef \= useRef\<Blob\[\]\>(\[\]);  
  const streamRef \= useRef\<MediaStream | null\>(null);

  // Ref critica: evita closure stale no MediaRecorder.onstop  
  const submitTurnRef \= useRef\<((blob: Blob) \=\> Promise\<void\>) | null\>(null);

  const currentQuestion \= questions\[currentIndex\];

  // Narrar pergunta ao entrar no estado LENDO  
  useEffect(() \=\> {  
    if (state \!== 'LENDO' || \!currentQuestion) return;  
    let cancelled \= false;  
    speakQuestion(currentQuestion.question\_text, session?.access\_token).catch(() \=\> {  
      if (\!cancelled) setError('Erro ao narrar a pergunta');  
    });  
    return () \=\> { cancelled \= true; };  
  }, \[state, currentIndex\]); // currentIndex — nao currentQuestion

  // Timer de gravacao  
  useEffect(() \=\> {  
    if (state \!== 'GRAVANDO') return;  
    if (timeLeft \<= 0\) { stopRecording(); return; }  
    const interval \= setInterval(() \=\> setTimeLeft((t) \=\> t \- 1), 1000);  
    return () \=\> clearInterval(interval);  
  }, \[state, timeLeft\]);

  const submitTurn \= useCallback(async (audioBlob: Blob) \=\> {  
    if (\!session) return;  
    setState('ENVIANDO');  
    try {  
      const formData \= new FormData();  
      formData.append('file', audioBlob, 'response.webm');  
      formData.append('session\_id', sessionId);  
      formData.append('question\_id', questions\[currentIndex\].id);  
      formData.append('turn\_number', String(currentIndex \+ 1));

      // NAO definir Content-Type — o browser adiciona o boundary automaticamente  
      const res \= await fetch('/api/process-turn', {  
        method: 'POST',  
        headers: { Authorization: \`Bearer ${session.access\_token}\` },  
        body: formData,  
      });

      if (\!res.ok) {  
        const errData \= await res.json().catch(() \=\> ({}));  
        throw new Error(errData.error || 'Erro ao processar resposta');  
      }

      const data \= await res.json();

      if (data.next\_action \=== 'next\_question') {  
        setCurrentIndex((prev) \=\> prev \+ 1);  
        setTimeLeft(TIME\_PER\_QUESTION);  
        setState('LENDO');  
      } else {  
        await handleSimulationEnd();  
      }  
    } catch (err: any) {  
      setError(err.message || 'Erro ao enviar resposta');  
      setState('LENDO');  
    }  
  }, \[session, sessionId, questions, currentIndex\]);

  // Manter ref sincronizada — chamada sempre que submitTurn muda  
  useEffect(() \=\> {  
    submitTurnRef.current \= submitTurn;  
  }, \[submitTurn\]);

  const handleSimulationEnd \= useCallback(async () \=\> {  
    if (\!session) return;  
    try {  
      const res \= await fetch('/api/evaluate', {  
        method: 'POST',  
        headers: {  
          'Content-Type': 'application/json',  
          Authorization: \`Bearer ${session.access\_token}\`,  
        },  
        body: JSON.stringify({ session\_id: sessionId }),  
      });  
      if (\!res.ok) throw new Error('Erro ao gerar avaliacao');  
      const evaluation \= await res.json();  
      navigate(\`/session/${sessionId}/report\`, { state: { evaluation } });  
    } catch (err: any) {  
      setError(err.message || 'Erro na avaliacao final');  
    }  
  }, \[session, sessionId, navigate\]);

  const startRecording \= useCallback(async () \=\> {  
    try {  
      const stream \= await navigator.mediaDevices.getUserMedia({ audio: true });  
      streamRef.current \= stream;  
      audioChunksRef.current \= \[\];

      const mimeType \= MediaRecorder.isTypeSupported('audio/webm;codecs=opus')  
        ? 'audio/webm;codecs=opus'  
        : 'audio/mp4';

      const recorder \= new MediaRecorder(stream, { mimeType });

      recorder.ondataavailable \= (e) \=\> {  
        if (e.data.size \> 0\) audioChunksRef.current.push(e.data);  
      };

      // Usa ref — NAO submitTurn diretamente (closure stale)  
      recorder.onstop \= () \=\> {  
        const blob \= new Blob(audioChunksRef.current, { type: mimeType });  
        streamRef.current?.getTracks().forEach((t) \=\> t.stop());  
        submitTurnRef.current?.(blob);  
      };

      mediaRecorderRef.current \= recorder;  
      recorder.start(100);  
      setState('GRAVANDO');  
    } catch {  
      setError('Nao foi possivel acessar o microfone. Verifique as permissoes.');  
    }  
  }, \[\]); // Sem dependencias — usa refs

  const stopRecording \= useCallback(() \=\> {  
    const recorder \= mediaRecorderRef.current;  
    if (recorder && recorder.state \!== 'inactive') recorder.stop();  
  }, \[\]);

  return (  
    \<div\>  
      {error && (  
        \<div\>  
          {error}  
          \<button onClick={() \=\> setError(null)}\>Fechar\</button\>  
        \</div\>  
      )}  
      \<p\>QUESTAO {currentIndex \+ 1} DE {questions.length}\</p\>  
      {state \=== 'LENDO' && currentQuestion && (  
        \<div\>  
          \<p\>{currentQuestion.topic}\</p\>  
          \<h2\>{currentQuestion.question\_text}\</h2\>  
          \<button onClick={startRecording}\>Iniciar resposta\</button\>  
        \</div\>  
      )}  
      {state \=== 'GRAVANDO' && (  
        \<div\>  
          \<p\>Tempo restante: {timeLeft}s\</p\>  
          \<button onClick={stopRecording}\>Finalizar resposta\</button\>  
        \</div\>  
      )}  
      {state \=== 'ENVIANDO' && \<p\>Processando sua resposta...\</p\>}  
    \</div\>  
  );  
}  
9\. Tela de Processamento Analítico (Barreira de Processamento)  
Após enviar a última resposta, o usuário NÃO vai direto para o relatório. Primeiro cai em uma tela de loading diferenciada enquanto POST /api/evaluate processa.

Requisitos UX desta tela  
Rota: /session/:id/report (com estado loading: true antes de receber o JSON)  
Objetivo: Criar expectativa e valor percebido — o usuário deve sentir que algo sério está sendo analisado  
Visual: Animação de "Raio-X Jurídico" ou "Auditoria" revisando os turnos salvos  
Texto sugerido: "O Oracle Jurídico está analisando sua fundamentação, detectando leis citadas e omissões críticas..."  
Duração: Enquanto o fetch para /api/evaluate não retornar  
Como implementar  
// No handleSimulationEnd — navegar primeiro com estado de loading, depois popular com data  
const handleSimulationEnd \= useCallback(async () \=\> {  
  if (\!session) return;

  // Navegar IMEDIATAMENTE para a rota do report com flag de loading  
  navigate(\`/session/${sessionId}/report\`, { state: { loading: true } });

  // A página Report.tsx detecta o estado loading e mostra a animação  
  // enquanto chama /api/evaluate internamente  
}, \[session, sessionId, navigate\]);  
// Em Report.tsx — detectar se está loading  
export default function Report() {  
  const location \= useLocation();  
  const \[evaluation, setEvaluation\] \= useState(location.state?.evaluation || null);  
  const \[loading, setLoading\] \= useState(location.state?.loading || false);  
  const { sessionId } \= useParams();  
  const { session } \= useAuth();

  useEffect(() \=\> {  
    if (\!loading || evaluation) return;  
    fetch('/api/evaluate', {  
      method: 'POST',  
      headers: { 'Content-Type': 'application/json', Authorization: \`Bearer ${session?.access\_token}\` },  
      body: JSON.stringify({ session\_id: sessionId }),  
    })  
      .then(r \=\> r.json())  
      .then(data \=\> { setEvaluation(data); setLoading(false); })  
      .catch(() \=\> setLoading(false));  
  }, \[loading\]);

  if (loading) return \<AnalyticalLoadingScreen /\>; // animação de raio-x  
  if (\!evaluation) return \<div\>Erro ao carregar avaliação.\</div\>;  
  return \<ReportContent evaluation={evaluation} /\>;  
}  
Estrutura do JSON de avaliação (retornado por /api/evaluate)  
{  
  "final\_score": 7.5,  
  "overall\_feedback": "Boa fundamentação geral, com omissões pontuais...",  
  "insights": \[  
    { "type": "strength", "text": "Citou corretamente o art. 121 do CP" },  
    { "type": "weakness", "text": "Esqueceu de mencionar o nexo causal" },  
    { "type": "critical\_omission", "text": "Não abordou a excludente de ilicitude" }  
  \],  
  "turns\_analysis": \[  
    {  
      "turn\_number": 1,  
      "question\_text": "Disserte sobre...",  
      "score": 8.0,  
      "feedback": "Resposta completa, boa citação de doutrina",  
      "key\_points\_hit": \["Teoria limitada da culpabilidade"\],  
      "key\_points\_missed": \["Teoria estrita da culpabilidade"\]  
    }  
  \]  
}  
Visual do Relatório (The "Linter" Experience)  
O relatório deve exibir dados duros, não feedbacks vagos:

Visual-Diff lado a lado: Transcrição do usuário vs. Gabarito Ideal  
Código de cores:  
🟢 Verde (\#10B981): Fundamentação correta, jurisprudência citada  
🔴 Vermelho (\#EF4444): Omissões de teses obrigatórias, erros técnicos  
Métricas: Nota 0–10 em: Postura, Fundamentação, Português Jurídico, Gestão de Tempo  
10\. Ambiente de Desenvolvimento Local  
O problema do Vite proxy com FormData  
O Vite usa um proxy reverso para redirecionar /api/\*. Ao enviar audio binario via FormData, o proxy as vezes perde o boundary do Content-Type. O servidor recebe um body malformado.

Solucao: vercel dev  
npm install \-g vercel  
vercel link  
vercel dev  \# porta 3000 por padrao  
O vercel dev simula o Edge Runtime localmente sem o proxy do Vite.

11\. Ordem de Implementacao  
FASE 1 — Infraestrutura  
  \[ \] Executar SQL do banco (Secao 3\)  
  \[ \] Criar .env.local (Secao 2\)  
  \[ \] src/lib/auth-middleware.ts  
  \[ \] src/lib/supabase.ts  
  \[ \] src/contexts/AuthContext.tsx

FASE 2 — APIs (testar cada uma com curl antes de avancar)  
  \[ \] api/session-start.ts  
  \[ \] api/tts.ts  
  \[ \] api/process-turn.ts  
  \[ \] api/evaluate.ts

FASE 3 — Frontend (seguir a jornada do candidato em ordem)  
  \[ \] Login.tsx (autenticacao Supabase)  
  \[ \] SessionNew.tsx (cards de config \+ chamada session-start)  
  \[ \] Session.tsx (maquina de estados LENDO/GRAVANDO/ENVIANDO)  
  \[ \] Report.tsx (loading analitico \+ relatorio com visual-diff)

FASE 4 — Validacao  
  \[ \] Fluxo completo: login \> config \> sessao \> loading \> relatorio  
  \[ \] Testar no Safari (mp4 ao inves de webm)  
  \[ \] Testar com microfone negado  
  \[ \] Validar animacoes: text-reveal, pulso vermelho, waveform  
  \[ \] Validar transicoes: 150-300ms ease-out, sem saltos de layout  
12\. Checklist Anti-Bug Final  
Tecnico:

\[ \] Nenhuma API key exposta via VITE\_  
\[ \] Content-Type nunca definido em requests FormData  
\[ \] crypto.randomUUID() em todo INSERT — nunca a IA gerando IDs  
\[ \] ideal\_answer nunca retornado ao frontend  
\[ \] submitTurnRef.current usado dentro do MediaRecorder.onstop  
\[ \] vercel dev para testes de audio (nao Vite proxy)  
\[ \] Fallback TTS para window.speechSynthesis  
\[ \] Microfone liberado apos cada gravacao (getTracks().forEach(t \=\> t.stop()))  
\[ \] Timer reseta ao avancar para a proxima pergunta  
\[ \] Sessao marcada como completed apos /api/evaluate  
UX (obrigatorio — nao opcional):

\[ \] Efeito text-reveal na exibicao do texto da pergunta  
\[ \] Visualizador de audio sutil durante TTS (indicando "Desembargador" falando)  
\[ \] Circulo pulsante vermelho (\#E63946) no estado GRAVANDO  
\[ \] Gravacao inicia automaticamente ao fim do TTS (nao so via botao)  
\[ \] Transicoes 150-300ms ease-out em todos os estados  
\[ \] Cursor cursor-pointer em todos os elementos clicáveis  
\[ \] Efeito glow/elevacao nos botoes ao hover  
\[ \] Tela de loading analitico entre ultima resposta e relatorio  
\[ \] Visual-diff no relatorio com verde/vermelho para acertos/omissoes  
\[ \] Nota exibida por categoria (Postura, Fundamentacao, Portugues Juridico, Tempo)  
13\. Design System (Tokens e Micro-Interacoes)  
Tema: "Cinematic Bureaucracy" — sobriedade de tribunal \+ modernidade de ferramenta de alta performance.

Tokens de Cor  
Token	Valor	Uso  
Background	\#0A0C0E	Canvas principal — dark mode profundo  
Surface Low	\#111316	Cards, containers principais  
Surface Mid	\#1A1C1E	Secoes secundarias, sidebars  
Surface High	\#1E2022	Hover states, elementos elevados  
Primary Red	\#E63946	Botoes de acao principal, estado GRAVANDO, erros  
Success	\#2D9B5A	Feedback positivo, conclusao  
Warning	\#F4A261	Timer quase no fim, destaques analiticos  
Diff Verde	\#10B981	Acertos no relatorio (jurisprudencia citada)  
Diff Vermelho	\#EF4444	Omissoes no relatorio (teses nao mencionadas)  
Text High	\#F0F0F0	Titulos, corpo principal  
Text Muted	\#8A8F98	Labels, informacao secundaria  
Text Dim	\#5B6068	Rodapes, placeholders  
Tipografia  
Titulos: Syne (Bold, futurista, alta personalidade)  
Corpo: Outfit (legivel, moderno, geometrico)  
Mono: JetBrains Mono (transcricoes, diffs, dados numericos)  
Micro-Interacoes Obrigatorias (ui-ux-pro-max)  
Elemento	Comportamento  
Todos os elementos clicaveis	cursor-pointer  
Botoes	Elevacao sutil \+ glow nas bordas ao hover  
Transicoes de estado	150-300ms ease-out — sem saltos de layout abruptos  
Texto da pergunta	Efeito text-reveal ao aparecer (caracter por caracter ou linha por linha)  
Estado GRAVANDO	Circulo pulsante \#E63946 indicando microfone ativo  
TTS ativo	Waveform animado (barras) indicando audio saindo  
Transicao entre perguntas	Fade suave — sem flash branco ou corte brusco  
Timer	Cor muda para Warning (\#F4A261) quando abaixo de 30s  
Efeitos Visuais  
Grain cinematografico: Overlay 2% de opacidade fixo — textura de filme  
Dark mode profundo: Nunca usar branco puro como background, mesmo em erros  
Criado em 2026-04-13. Atualizado com UX\_SIMULATOR\_FLOW.md. Baseado nos erros reais da implementacao v1 do Tribuna Virtual.  
