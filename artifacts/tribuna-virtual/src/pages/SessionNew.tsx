import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../hooks/useAuth';

const SUBJECTS = [
  { id: 'direito-penal', label: 'Direito Penal', icon: '§', desc: 'CP, crimes em espécie, teoria do crime' },
  { id: 'processo-penal', label: 'Processo Penal', icon: '⚖', desc: 'CPP, prisões, provas, recursos' },
  { id: 'direito-constitucional', label: 'Direito Constitucional', icon: '📜', desc: 'CF/88, direitos fundamentais, controle de constitucionalidade' },
  { id: 'legislacao-especial', label: 'Legislação Especial', icon: '⚡', desc: 'Lei de Drogas, ECA, Estatuto do Desarmamento' },
  { id: 'direito-administrativo', label: 'Direito Administrativo', icon: '🏛', desc: 'Atos administrativos, licitação, servidores' },
  { id: 'criminologia', label: 'Criminologia', icon: '🔍', desc: 'Teorias do crime, vitimologia, prevenção' },
];

const DIFFICULTIES = [
  { id: 'Padrão', label: 'Padrão', desc: 'Questões de nível médio, conceitos fundamentais', color: '#2D9B5A' },
  { id: 'Difícil', label: 'Difícil', desc: 'Casos complexos, jurisprudência avançada', color: '#F4A261' },
  { id: 'Banca Real', label: 'Banca Real', desc: 'Simulação fiel de bancas examinadoras reais', color: '#E63946' },
];

const BANCAS = [
  { id: 'CESPE', label: 'CESPE', desc: 'Argumentação profunda, jurisprudência STF/STJ' },
  { id: 'FCC', label: 'FCC', desc: 'Literalidade legal, prazos e procedimentos' },
  { id: 'VUNESP', label: 'VUNESP', desc: 'Casos práticos e aplicação da lei' },
  { id: 'FUNDEP', label: 'FUNDEP', desc: 'Doutrina majoritária e legislação estadual' },
  { id: 'Banca Própria', label: 'Banca Própria', desc: 'Realidade operacional da Delegacia' },
];

const QUESTION_COUNTS = [3, 4, 5, 6, 8, 10];

const LOADING_STAGES = [
  { label: 'Verificando credenciais da banca...', icon: '🔐' },
  { label: 'Consultando legislação brasileira...', icon: '📚' },
  { label: 'Formulando questões jurídicas...', icon: '⚖' },
  { label: 'Preparando sala de audiência...', icon: '🏛' },
];

const LEGAL_TIPS = [
  'O princípio da legalidade penal exige lei anterior que defina o crime — art. 5º, XXXIX, CF/88.',
  'A prisão em flagrante deve ser comunicada ao juiz em até 24h — art. 310, CPP.',
  'O inquérito policial é presidido pelo Delegado de Polícia, bacharel em Direito — art. 2º, Lei 12.830/13.',
  'O contraditório e a ampla defesa são garantias do processo, não do IP — Súmula Vinculante 14 diferencia acesso.',
  'A Lei de Drogas (11.343/06) adotou a teoria tripartite: tráfico, uso e porte para uso pessoal distintos.',
  'Confissão tem valor relativo — deve ser cotejada com outros elementos probatórios (art. 197, CPP).',
  'A denúncia anônima, sozinha, não autoriza busca e apreensão — exige diligências prévias de confirmação.',
];

function CinematicLoading() {
  const [stageIndex, setStageIndex] = useState(0);
  const [progress, setProgress] = useState(4);
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const durations = [3000, 3500, 4500, 5000];
    let elapsed = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];

    LOADING_STAGES.forEach((_, i) => {
      const t = setTimeout(() => {
        setStageIndex(i);
        setProgress(Math.round(((i + 1) / LOADING_STAGES.length) * 92));
      }, elapsed);
      timers.push(t);
      elapsed += durations[i] ?? 3000;
    });

    const tipInterval = setInterval(() => {
      setTipIndex(t => (t + 1) % LEGAL_TIPS.length);
    }, 4000);

    return () => {
      timers.forEach(clearTimeout);
      clearInterval(tipInterval);
    };
  }, []);

  return (
    <div className="analytical-loading">
      <div className="grain-overlay" />
      <motion.div
        className="analytical-content"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <motion.div
          className="oracle-icon"
          animate={{ rotate: [0, 5, -5, 0] }}
          transition={{ duration: 3, repeat: Infinity }}
        >
          ⚖
        </motion.div>
        <div className="oracle-title">ORACLE JURÍDICO</div>
        <div className="oracle-subtitle">Preparando sua bancada examinadora</div>

        <div className="oracle-steps">
          {LOADING_STAGES.map((stage, i) => (
            <div
              key={i}
              className={`oracle-step ${i < stageIndex ? 'done' : i === stageIndex ? 'active' : ''}`}
            >
              <span className="step-dot">
                {i < stageIndex ? '✓' : i === stageIndex ? '›' : '·'}
              </span>
              <span>{stage.label}</span>
            </div>
          ))}
        </div>

        <div className="oracle-bar-track">
          <motion.div
            className="oracle-bar-fill"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tipIndex}
            className="loading-tip"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4 }}
          >
            <span className="loading-tip-label">DICA JURÍDICA</span>
            <span className="loading-tip-text">{LEGAL_TIPS[tipIndex]}</span>
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export default function SessionNew() {
  const { session } = useAuth();
  const [, navigate] = useLocation();
  const [subject, setSubject] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [banca, setBanca] = useState('');
  const [questionsCount, setQuestionsCount] = useState(4);
  const [arguicaoMode, setArguicaoMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canStart = subject && difficulty && banca;

  const handleStart = async () => {
    if (!canStart || !session) return;
    setError(null);
    setLoading(true);
    try {
      const subjectLabel = SUBJECTS.find(s => s.id === subject)?.label || subject;
      const res = await fetch('/api/session-start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ subject: subjectLabel, difficulty, questionsCount, banca, arguicaoMode }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Erro ao iniciar sessão');
      }
      const data = await res.json();
      sessionStorage.setItem(`tv-questions-${data.session_id}`, JSON.stringify(data.questions));
      sessionStorage.setItem(`tv-arguicao-${data.session_id}`, String(data.arguicao_mode));
      sessionStorage.setItem(`tv-banca-${data.session_id}`, banca);
      navigate(`/session/${data.session_id}`);
    } catch (err: any) {
      setError(err.message || 'Erro ao iniciar simulação');
      setLoading(false);
    }
  };

  if (loading) return <CinematicLoading />;

  return (
    <div className="session-new-page">
      <div className="grain-overlay" />

      <div className="session-new-header">
        <button className="btn-back cursor-pointer" onClick={() => navigate('/dashboard')}>
          ← Dashboard
        </button>
        <h1 className="session-new-title">Nova Simulação</h1>
        <p className="session-new-subtitle">Configure sua prova oral</p>
      </div>

      <div className="session-new-content">
        <section className="config-section">
          <h2 className="config-title">
            <span className="config-number">01</span>
            Área do Direito
          </h2>
          <div className="subjects-grid">
            {SUBJECTS.map(s => (
              <motion.button
                key={s.id}
                className={`subject-card cursor-pointer ${subject === s.id ? 'active' : ''}`}
                onClick={() => setSubject(s.id)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                <span className="subject-icon">{s.icon}</span>
                <span className="subject-label">{s.label}</span>
                <span className="subject-desc">{s.desc}</span>
              </motion.button>
            ))}
          </div>
        </section>

        <section className="config-section">
          <h2 className="config-title">
            <span className="config-number">02</span>
            Nível de Dificuldade
          </h2>
          <div className="difficulties-grid">
            {DIFFICULTIES.map(d => (
              <motion.button
                key={d.id}
                className={`difficulty-card cursor-pointer ${difficulty === d.id ? 'active' : ''}`}
                onClick={() => setDifficulty(d.id)}
                style={{ '--diff-color': d.color } as React.CSSProperties}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                <span className="diff-label">{d.label}</span>
                <span className="diff-desc">{d.desc}</span>
              </motion.button>
            ))}
          </div>
        </section>

        <section className="config-section">
          <h2 className="config-title">
            <span className="config-number">03</span>
            Banca Examinadora
          </h2>
          <div className="banca-grid">
            {BANCAS.map(b => (
              <motion.button
                key={b.id}
                className={`banca-card cursor-pointer ${banca === b.id ? 'active' : ''}`}
                onClick={() => setBanca(b.id)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                <span className="banca-label">{b.label}</span>
                <span className="banca-desc">{b.desc}</span>
              </motion.button>
            ))}
          </div>
        </section>

        <section className="config-section">
          <h2 className="config-title">
            <span className="config-number">04</span>
            Número de Questões
          </h2>
          <div className="count-grid">
            {QUESTION_COUNTS.map(n => (
              <motion.button
                key={n}
                className={`count-btn cursor-pointer ${questionsCount === n ? 'active' : ''}`}
                onClick={() => setQuestionsCount(n)}
                whileTap={{ scale: 0.95 }}
              >
                {n}
              </motion.button>
            ))}
          </div>
        </section>

        <section className="config-section arguicao-section">
          <h2 className="config-title">
            <span className="config-number">05</span>
            Arguição Cruzada
          </h2>
          <motion.button
            className={`arguicao-toggle cursor-pointer ${arguicaoMode ? 'active' : ''}`}
            onClick={() => setArguicaoMode(v => !v)}
            whileTap={{ scale: 0.98 }}
          >
            <div className="arguicao-toggle-left">
              <span className="arguicao-icon">⚡</span>
              <div className="arguicao-texts">
                <span className="arguicao-title">Ativar Arguição Cruzada</span>
                <span className="arguicao-desc">
                  Após cada resposta, o examinador questionará inconsistências ou omissões detectadas pela IA
                </span>
              </div>
            </div>
            <div className={`toggle-switch ${arguicaoMode ? 'on' : ''}`}>
              <div className="toggle-knob" />
            </div>
          </motion.button>
          {arguicaoMode && (
            <motion.p
              className="arguicao-warning"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
            >
              Modo avançado — cada questão terá uma rodada extra de arguição. Sessão mais longa e avaliação mais rigorosa.
            </motion.p>
          )}
        </section>

        {error && (
          <motion.div className="form-error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {error}
          </motion.div>
        )}

        <motion.button
          className={`btn-start-exam cursor-pointer ${!canStart ? 'disabled' : ''}`}
          onClick={handleStart}
          disabled={!canStart || loading}
          whileHover={canStart ? { scale: 1.02 } : {}}
          whileTap={canStart ? { scale: 0.98 } : {}}
        >
          {arguicaoMode ? 'Iniciar Simulação com Arguição' : 'Iniciar Simulação'}
        </motion.button>
      </div>
    </div>
  );
}
