import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useParams } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';

type SessionState = 'LENDO' | 'GRAVANDO' | 'ENVIANDO';

interface Question {
  id: string;
  question_text: string;
  topic: string;
  order_index: number;
}

const TIME_PER_QUESTION = 180;

async function speakQuestion(text: string, token?: string): Promise<void> {
  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) throw new Error('TTS failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    await new Promise<void>((resolve) => {
      const audio = new Audio(url);
      audio.onended = () => { URL.revokeObjectURL(url); resolve(); };
      audio.onerror = () => { URL.revokeObjectURL(url); resolve(); };
      audio.play().catch(() => resolve());
    });
  } catch {
    await new Promise<void>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'pt-BR';
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      window.speechSynthesis.speak(utterance);
    });
  }
}

function TextReveal({ text }: { text: string }) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    setDisplayed('');
    setDone(false);
    let i = 0;
    const id = setInterval(() => {
      setDisplayed(text.slice(0, i + 1));
      i++;
      if (i >= text.length) { clearInterval(id); setDone(true); }
    }, 18);
    return () => clearInterval(id);
  }, [text]);

  return (
    <p className="question-text">
      {displayed}
      {!done && <span className="cursor-blink">|</span>}
    </p>
  );
}

function WaveformVisualizer() {
  return (
    <div className="waveform-container">
      {Array.from({ length: 7 }).map((_, i) => (
        <div
          key={i}
          className="waveform-bar"
          style={{ animationDelay: `${i * 0.1}s` }}
        />
      ))}
    </div>
  );
}

function TimerDisplay({ timeLeft }: { timeLeft: number }) {
  const mins = Math.floor(timeLeft / 60).toString().padStart(2, '0');
  const secs = (timeLeft % 60).toString().padStart(2, '0');
  const isWarning = timeLeft <= 30;
  return (
    <div className={`timer-display ${isWarning ? 'warning' : ''}`}>
      {mins}:{secs}
    </div>
  );
}

export default function Session() {
  const { id: sessionId } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { session } = useAuth();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [state, setState] = useState<SessionState>('LENDO');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TIME_PER_QUESTION);
  const [error, setError] = useState<string | null>(null);
  const [isTtsSpeaking, setIsTtsSpeaking] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const submitTurnRef = useRef<((blob: Blob) => Promise<void>) | null>(null);

  // Read questions from navigation state (passed from SessionNew)
  useEffect(() => {
    const stateData = (window.history.state as any);
    if (stateData?.questions) {
      setQuestions(stateData.questions);
    }
  }, []);

  const currentQuestion = questions[currentIndex];

  // TTS narration when entering LENDO state
  useEffect(() => {
    if (state !== 'LENDO' || !currentQuestion) return;
    let cancelled = false;
    setIsTtsSpeaking(true);
    speakQuestion(currentQuestion.question_text, session?.access_token)
      .then(() => {
        if (!cancelled) {
          setIsTtsSpeaking(false);
          startRecording();
        }
      })
      .catch(() => {
        if (!cancelled) setIsTtsSpeaking(false);
      });
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, currentIndex]);

  // Recording timer
  useEffect(() => {
    if (state !== 'GRAVANDO') return;
    if (timeLeft <= 0) { stopRecording(); return; }
    const interval = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, timeLeft]);

  const submitTurn = useCallback(async (audioBlob: Blob) => {
    if (!session || !currentQuestion) return;
    setState('ENVIANDO');
    try {
      const formData = new FormData();
      formData.append('file', audioBlob, 'response.webm');
      formData.append('session_id', sessionId!);
      formData.append('question_id', currentQuestion.id);
      formData.append('turn_number', String(currentIndex + 1));

      // CRITICAL: Do NOT set Content-Type — browser adds boundary automatically
      const res = await fetch('/api/process-turn', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Erro ao processar resposta');
      }

      const data = await res.json();

      if (data.next_action === 'next_question') {
        setCurrentIndex(prev => prev + 1);
        setTimeLeft(TIME_PER_QUESTION);
        setState('LENDO');
      } else {
        window.history.pushState({ loading: true }, '', `/session/${sessionId}/report`);
        navigate(`/session/${sessionId}/report`);
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao enviar resposta');
      setState('LENDO');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, sessionId, currentIndex, currentQuestion]);

  // Keep ref synchronized — critical for stale closure fix in MediaRecorder.onstop
  useEffect(() => {
    submitTurnRef.current = submitTurn;
  }, [submitTurn]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/mp4';

      const recorder = new MediaRecorder(stream, { mimeType });

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      // Use ref — NOT submitTurn directly (stale closure)
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        streamRef.current?.getTracks().forEach(t => t.stop());
        submitTurnRef.current?.(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(100);
      setState('GRAVANDO');
    } catch {
      setError('Não foi possível acessar o microfone. Verifique as permissões.');
    }
  }, []);

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  }, []);

  if (questions.length === 0) {
    return (
      <div className="session-page">
        <div className="grain-overlay" />
        <div className="session-loading">
          <div className="loading-spinner" />
          <p>Carregando sessão...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="session-page">
      <div className="grain-overlay" />

      <div className="session-header">
        <div className="session-progress">
          <span className="progress-label">QUESTÃO</span>
          <span className="progress-current">{currentIndex + 1}</span>
          <span className="progress-sep">/</span>
          <span className="progress-total">{questions.length}</span>
        </div>
        <div className="progress-bar-track">
          <motion.div
            className="progress-bar-fill"
            animate={{ width: `${((currentIndex) / questions.length) * 100}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      <div className="session-main">
        {error && (
          <motion.div
            className="form-error session-error"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {error}
            <button className="cursor-pointer" onClick={() => setError(null)}>✕</button>
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={`question-${currentIndex}`}
            className="question-container"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.3 }}
          >
            {currentQuestion && (
              <>
                <div className="question-meta">
                  <span className="question-topic">{currentQuestion.topic}</span>
                  <span className="question-index">Questão {currentQuestion.order_index}</span>
                </div>
                <TextReveal text={currentQuestion.question_text} />
              </>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="session-controls">
          <AnimatePresence mode="wait">
            {state === 'LENDO' && (
              <motion.div
                key="lendo"
                className="state-lendo"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {isTtsSpeaking ? (
                  <div className="tts-indicator">
                    <WaveformVisualizer />
                    <span className="tts-label">Desembargador lendo a questão...</span>
                  </div>
                ) : (
                  <button
                    className="btn-start-recording cursor-pointer"
                    onClick={startRecording}
                  >
                    <span className="recording-dot" />
                    Iniciar Resposta
                  </button>
                )}
              </motion.div>
            )}

            {state === 'GRAVANDO' && (
              <motion.div
                key="gravando"
                className="state-gravando"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="recording-indicator">
                  <motion.div
                    className="pulse-ring"
                    animate={{ scale: [1, 1.4, 1], opacity: [1, 0.3, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                  <div className="pulse-dot" />
                </div>
                <TimerDisplay timeLeft={timeLeft} />
                <button
                  className="btn-stop-recording cursor-pointer"
                  onClick={stopRecording}
                >
                  Concluir Resposta
                </button>
              </motion.div>
            )}

            {state === 'ENVIANDO' && (
              <motion.div
                key="enviando"
                className="state-enviando"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="loading-spinner" />
                <p className="enviando-text">Processando sua resposta...</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
