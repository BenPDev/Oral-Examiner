import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useParams } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../hooks/useAuth';

type SessionState = 'LENDO' | 'GRAVANDO' | 'ENVIANDO' | 'ARGUINDO';

interface Question {
  id: string;
  question_text: string;
  topic: string;
  order_index: number;
}

const TIME_PER_QUESTION = 180;
const TIME_PER_ARGUICAO = 90;

function speakQuestion(text: string, token?: string, isArguicao = false): { promise: Promise<void>; cancel: () => void } {
  let cancelled = false;
  let audioEl: HTMLAudioElement | null = null;

  const cancel = () => {
    cancelled = true;
    if (audioEl) { audioEl.pause(); audioEl.src = ''; }
    window.speechSynthesis.cancel();
  };

  const promise = (async () => {
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ text, isArguicao }),
      });
      if (!res.ok) throw new Error('TTS failed');
      if (cancelled) return;
      const blob = await res.blob();
      if (cancelled) return;
      const url = URL.createObjectURL(blob);
      await new Promise<void>((resolve) => {
        if (cancelled) { URL.revokeObjectURL(url); resolve(); return; }
        audioEl = new Audio(url);
        audioEl.onended = () => { URL.revokeObjectURL(url); resolve(); };
        audioEl.onerror = () => { URL.revokeObjectURL(url); resolve(); };
        audioEl.play().catch(() => resolve());
      });
    } catch {
      if (cancelled) return;
      await new Promise<void>((resolve) => {
        if (cancelled) { resolve(); return; }
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'pt-BR';
        utterance.onend = () => resolve();
        utterance.onerror = () => resolve();
        window.speechSynthesis.speak(utterance);
      });
    }
  })();

  return { promise, cancel };
}

const ENVIANDO_STEPS_MAIN = [
  'Comprimindo áudio...',
  'Transcrevendo resposta...',
  'Registrando turno...',
];

const ENVIANDO_STEPS_ARGUICAO = [
  'Analisando inconsistências...',
  'Transcrevendo arguição...',
  'Registrando resposta...',
];

function EnviandoSteps({ isArguicao }: { isArguicao: boolean }) {
  const steps = isArguicao ? ENVIANDO_STEPS_ARGUICAO : ENVIANDO_STEPS_MAIN;
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const timers = steps.map((_, i) =>
      setTimeout(() => setStepIndex(i), i * 2200)
    );
    return () => timers.forEach(clearTimeout);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="enviando-steps">
      <div className="enviando-steps-list">
        {steps.map((step, i) => (
          <motion.div
            key={step}
            className={`enviando-step ${i < stepIndex ? 'done' : i === stepIndex ? 'active' : 'pending'}`}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.12 }}
          >
            <span className="enviando-step-dot">
              {i < stepIndex ? '✓' : i === stepIndex ? (
                <motion.span
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 1, repeat: Infinity }}
                >›</motion.span>
              ) : '·'}
            </span>
            <span className="enviando-step-label">{step}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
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
        <div key={i} className="waveform-bar" style={{ animationDelay: `${i * 0.1}s` }} />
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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sessionState, setSessionState] = useState<SessionState>('LENDO');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TIME_PER_QUESTION);
  const [error, setError] = useState<string | null>(null);
  const [isTtsSpeaking, setIsTtsSpeaking] = useState(false);

  // Arguição Cruzada state
  const [arguicaoMode, setArguicaoMode] = useState(false);
  const [arguicaoQuestion, setArguicaoQuestion] = useState<string | null>(null);
  const isArguicaoTurnRef = useRef(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const submitTurnRef = useRef<((blob: Blob) => Promise<void>) | null>(null);

  // Load questions: sessionStorage first, then API fallback
  useEffect(() => {
    if (!sessionId) return;

    const stored = sessionStorage.getItem(`tv-questions-${sessionId}`);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setQuestions(parsed);
          setArguicaoMode(sessionStorage.getItem(`tv-arguicao-${sessionId}`) === 'true');
          return;
        }
      } catch { /* fall through */ }
    }

    if (!session) return;
    fetch(`/api/sessions/${sessionId}/questions`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then(r => r.json())
      .then(data => {
        if (data.questions && data.questions.length > 0) {
          setQuestions(data.questions);
          sessionStorage.setItem(`tv-questions-${sessionId}`, JSON.stringify(data.questions));
        } else {
          setLoadError('Sessão não encontrada ou sem questões.');
        }
      })
      .catch(() => setLoadError('Erro ao carregar sessão. Verifique a conexão.'));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, session?.access_token]);

  const currentQuestion = questions[currentIndex];

  // TTS for main questions (LENDO state)
  useEffect(() => {
    if (sessionState !== 'LENDO' || !currentQuestion) return;
    let active = true;
    setIsTtsSpeaking(true);
    const { promise, cancel } = speakQuestion(currentQuestion.question_text, session?.access_token);
    promise
      .then(() => {
        if (active) { setIsTtsSpeaking(false); startRecording(); }
      })
      .catch(() => { if (active) setIsTtsSpeaking(false); });
    return () => { active = false; cancel(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionState, currentIndex, questions.length]);

  // TTS for arguição questions (ARGUINDO state)
  useEffect(() => {
    if (sessionState !== 'ARGUINDO' || !arguicaoQuestion) return;
    let active = true;
    setIsTtsSpeaking(true);
    const { promise, cancel } = speakQuestion(arguicaoQuestion, session?.access_token, true);
    promise
      .then(() => {
        if (active) { setIsTtsSpeaking(false); startArguicaoRecording(); }
      })
      .catch(() => { if (active) setIsTtsSpeaking(false); });
    return () => { active = false; cancel(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionState, arguicaoQuestion]);

  // Timer for GRAVANDO state
  useEffect(() => {
    if (sessionState !== 'GRAVANDO') return;
    const limit = isArguicaoTurnRef.current ? TIME_PER_ARGUICAO : TIME_PER_QUESTION;
    if (timeLeft <= 0) { stopRecording(); return; }
    const interval = setInterval(() => setTimeLeft(t => t - 1), 1000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionState, timeLeft]);

  const submitTurn = useCallback(async (audioBlob: Blob) => {
    if (!session || !currentQuestion) return;
    const isArguicao = isArguicaoTurnRef.current;
    setSessionState('ENVIANDO');

    try {
      const formData = new FormData();
      formData.append('file', audioBlob, 'response.webm');
      formData.append('session_id', sessionId!);
      formData.append('question_id', currentQuestion.id);
      formData.append('turn_number', String(currentIndex + 1));
      formData.append('arguicao_mode', String(arguicaoMode));
      formData.append('is_arguicao', String(isArguicao));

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

      // If we just answered a main turn and got an arguição question back
      if (!isArguicao && data.arguicao_question) {
        isArguicaoTurnRef.current = false; // will be set to true in startArguicaoRecording
        setArguicaoQuestion(data.arguicao_question);
        setSessionState('ARGUINDO');
        return;
      }

      // Main flow continues: next question or end
      isArguicaoTurnRef.current = false;
      setArguicaoQuestion(null);

      if (data.next_action === 'next_question') {
        setCurrentIndex(prev => prev + 1);
        setTimeLeft(TIME_PER_QUESTION);
        setSessionState('LENDO');
      } else {
        sessionStorage.removeItem(`tv-questions-${sessionId}`);
        sessionStorage.removeItem(`tv-arguicao-${sessionId}`);
        navigate(`/session/${sessionId}/report`);
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao enviar resposta');
      isArguicaoTurnRef.current = false;
      setSessionState('LENDO');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, sessionId, currentIndex, currentQuestion, arguicaoMode]);

  useEffect(() => {
    submitTurnRef.current = submitTurn;
  }, [submitTurn]);

  const doRecord = useCallback(async (timerSeconds: number, isArguicao: boolean) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];
      isArguicaoTurnRef.current = isArguicao;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/mp4';

      const recorder = new MediaRecorder(stream, { mimeType });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        streamRef.current?.getTracks().forEach(t => t.stop());
        submitTurnRef.current?.(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(100);
      setTimeLeft(timerSeconds);
      setSessionState('GRAVANDO');
    } catch {
      setError('Não foi possível acessar o microfone. Verifique as permissões.');
    }
  }, []);

  const startRecording = useCallback(() => doRecord(TIME_PER_QUESTION, false), [doRecord]);
  const startArguicaoRecording = useCallback(() => doRecord(TIME_PER_ARGUICAO, true), [doRecord]);

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  }, []);

  // Loading / error state
  if (questions.length === 0) {
    return (
      <div className="session-page">
        <div className="grain-overlay" />
        <div className="session-loading">
          <div className="loading-spinner" />
          {loadError ? (
            <>
              <p style={{ color: '#E63946', marginTop: '1rem' }}>{loadError}</p>
              <button className="btn-back cursor-pointer" style={{ marginTop: '1rem' }} onClick={() => navigate('/dashboard')}>
                ← Voltar ao Dashboard
              </button>
            </>
          ) : (
            <p>Carregando sessão...</p>
          )}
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
          {arguicaoMode && (
            <span className="arguicao-badge">ARGUIÇÃO</span>
          )}
        </div>
        <div className="progress-bar-track">
          <motion.div
            className="progress-bar-fill"
            animate={{ width: `${(currentIndex / questions.length) * 100}%` }}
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
          {sessionState === 'ARGUINDO' ? (
            <motion.div
              key="arguindo-question"
              className="question-container arguindo-container"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.3 }}
            >
              <div className="question-meta">
                <span className="question-topic arguicao-topic">⚡ ARGUIÇÃO CRUZADA</span>
                <span className="question-index">Questão {currentIndex + 1}</span>
              </div>
              {arguicaoQuestion && <TextReveal text={arguicaoQuestion} />}
            </motion.div>
          ) : (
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
          )}
        </AnimatePresence>

        <div className="session-controls">
          <AnimatePresence mode="wait">
            {(sessionState === 'LENDO' || sessionState === 'ARGUINDO') && (
              <motion.div
                key={sessionState}
                className="state-lendo"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {isTtsSpeaking ? (
                  <div className="tts-indicator">
                    <WaveformVisualizer />
                    <span className="tts-label">
                      {sessionState === 'ARGUINDO'
                        ? 'Examinador questionando...'
                        : 'Desembargador lendo a questão...'}
                    </span>
                  </div>
                ) : (
                  <button
                    className="btn-start-recording cursor-pointer"
                    onClick={sessionState === 'ARGUINDO' ? startArguicaoRecording : startRecording}
                  >
                    <span className="recording-dot" />
                    {sessionState === 'ARGUINDO' ? 'Responder Arguição' : 'Iniciar Resposta'}
                  </button>
                )}
              </motion.div>
            )}

            {sessionState === 'GRAVANDO' && (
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
                {isArguicaoTurnRef.current && (
                  <p className="arguicao-recording-label">Respondendo arguição — {TIME_PER_ARGUICAO}s</p>
                )}
                <button className="btn-stop-recording cursor-pointer" onClick={stopRecording}>
                  Concluir Resposta
                </button>
              </motion.div>
            )}

            {sessionState === 'ENVIANDO' && (
              <motion.div
                key="enviando"
                className="state-enviando"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <EnviandoSteps isArguicao={isArguicaoTurnRef.current} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
