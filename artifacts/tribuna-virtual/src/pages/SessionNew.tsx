import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../hooks/useAuth';
import { useDisciplines } from '../hooks/useQuestionBank';

// ─── Static data ──────────────────────────────────────────────────────────────

const AI_SUBJECTS = [
  { id: 'direito-penal',          label: 'Direito Penal',          icon: '⚖', desc: 'CP, crimes em espécie, teoria do crime' },
  { id: 'processo-penal',         label: 'Processo Penal',         icon: '🔍', desc: 'CPP, prisões, provas, recursos' },
  { id: 'direito-constitucional', label: 'Direito Constitucional', icon: '📜', desc: 'CF/88, direitos fundamentais, controle' },
  { id: 'legislacao-especial',    label: 'Legislação Especial',    icon: '⚡', desc: 'Lei de Drogas, ECA, Estatuto do Desarmamento' },
  { id: 'direito-administrativo', label: 'Direito Administrativo', icon: '🏛', desc: 'Atos administrativos, licitação, servidores' },
  { id: 'criminologia',           label: 'Criminologia',           icon: '🧠', desc: 'Teorias do crime, vitimologia, prevenção' },
];

const DIFFICULTIES = [
  { id: 'Padrão',     label: 'Padrão',     desc: 'Questões de nível médio, conceitos fundamentais', color: '#2D9B5A' },
  { id: 'Difícil',    label: 'Difícil',    desc: 'Casos complexos, jurisprudência avançada',       color: '#F4A261' },
  { id: 'Banca Real', label: 'Banca Real', desc: 'Simulação fiel de bancas examinadoras reais',   color: '#E63946' },
];

const BANCAS = [
  { id: 'CESPE',       label: 'CESPE',       desc: 'Argumentação profunda, jurisprudência STF/STJ' },
  { id: 'FCC',         label: 'FCC',         desc: 'Literalidade legal, prazos e procedimentos' },
  { id: 'VUNESP',      label: 'VUNESP',      desc: 'Casos práticos e aplicação da lei' },
  { id: 'FUNDEP',      label: 'FUNDEP',      desc: 'Doutrina majoritária e legislação estadual' },
  { id: 'Banca Própria', label: 'Banca Própria', desc: 'Realidade operacional da Delegacia' },
];

const QUESTION_COUNTS = [3, 4, 5, 6, 8, 10];

// Loading stages differ between modes
const LOADING_STAGES_AI = [
  { label: 'Verificando credenciais da banca...', icon: '🔐' },
  { label: 'Consultando legislação brasileira...', icon: '📚' },
  { label: 'Formulando questões jurídicas...',     icon: '⚖' },
  { label: 'Preparando sala de audiência...',      icon: '🏛' },
];

const LOADING_STAGES_CURATED = [
  { label: 'Consultando banco de questões...',    icon: '📚' },
  { label: 'Aplicando algoritmo Leitner...',       icon: '🎯' },
  { label: 'Selecionando questões prioritárias...', icon: '⚖' },
  { label: 'Preparando sala de audiência...',      icon: '🏛' },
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

// ─── CinematicLoading ─────────────────────────────────────────────────────────

function CinematicLoading({ mode }: { mode: 'ai' | 'curated' }) {
  const stages = mode === 'curated' ? LOADING_STAGES_CURATED : LOADING_STAGES_AI;
  const [stageIndex, setStageIndex] = useState(0);
  const [progress, setProgress]     = useState(4);
  const [tipIndex, setTipIndex]     = useState(0);

  useEffect(() => {
    const durations = [2000, 2500, 3000, 3500];
    let elapsed = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];

    stages.forEach((_, i) => {
      const t = setTimeout(() => {
        setStageIndex(i);
        setProgress(Math.round(((i + 1) / stages.length) * 92));
      }, elapsed);
      timers.push(t);
      elapsed += durations[i] ?? 2500;
    });

    const tipInterval = setInterval(() => {
      setTipIndex(t => (t + 1) % LEGAL_TIPS.length);
    }, 4000);

    return () => { timers.forEach(clearTimeout); clearInterval(tipInterval); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
        <div className="oracle-title">
          {mode === 'curated' ? 'BANCO CURADO' : 'ORACLE JURÍDICO'}
        </div>
        <div className="oracle-subtitle">Preparando sua bancada examinadora</div>

        <div className="oracle-steps">
          {stages.map((stage, i) => (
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

// ─── AI Mode ──────────────────────────────────────────────────────────────────

function AiModeConfig({
  subject, setSubject,
  difficulty, setDifficulty,
  banca, setBanca,
  questionsCount, setQuestionsCount,
}: {
  subject: string; setSubject: (s: string) => void;
  difficulty: string; setDifficulty: (d: string) => void;
  banca: string; setBanca: (b: string) => void;
  questionsCount: number; setQuestionsCount: (n: number) => void;
}) {
  return (
    <>
      <section className="config-section">
        <h2 className="config-title">
          <span className="config-number">01</span>
          Área do Direito
        </h2>
        <div className="subjects-grid">
          {AI_SUBJECTS.map(s => (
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
    </>
  );
}

// ─── Curated Mode ─────────────────────────────────────────────────────────────

function CuratedModeConfig({
  discipline, setDiscipline,
  questionsCount, setQuestionsCount,
}: {
  discipline: string; setDiscipline: (d: string) => void;
  questionsCount: number; setQuestionsCount: (n: number) => void;
}) {
  const { data: disciplines, isLoading } = useDisciplines();

  return (
    <>
      <section className="config-section">
        <h2 className="config-title">
          <span className="config-number">01</span>
          Matéria
        </h2>
        <p className="config-subtitle">
          As questões são selecionadas pelo algoritmo Leitner — prioriza o que você mais precisa revisar.
        </p>

        {isLoading ? (
          <div style={{ color: 'var(--text-dim)', fontSize: '0.9rem', padding: '1rem 0' }}>
            Carregando matérias...
          </div>
        ) : (
          <div className="subjects-grid">
            {(disciplines ?? []).map(d => (
              <motion.button
                key={d.slug}
                className={`subject-card cursor-pointer ${discipline === d.slug ? 'active' : ''}`}
                onClick={() => setDiscipline(d.slug)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                <span className="subject-icon">{d.icon}</span>
                <span className="subject-label">{d.label}</span>
                <span className="subject-desc">
                  {d.question_count > 0
                    ? `${d.question_count} questão${d.question_count !== 1 ? 'ões' : ''} disponíve${d.question_count !== 1 ? 'is' : 'l'}`
                    : 'Em curadoria — em breve'}
                </span>
                {d.question_count === 0 && (
                  <span style={{
                    position: 'absolute', top: 8, right: 8,
                    fontSize: '0.65rem', color: 'var(--text-dim)',
                    background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: 4,
                  }}>
                    em breve
                  </span>
                )}
              </motion.button>
            ))}
          </div>
        )}
      </section>

      <section className="config-section">
        <h2 className="config-title">
          <span className="config-number">02</span>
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

      {discipline && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            padding: '12px 16px',
            background: 'rgba(230, 57, 70, 0.08)',
            border: '1px solid rgba(230, 57, 70, 0.2)',
            borderRadius: 8,
            fontSize: '0.8rem',
            color: 'var(--text-dim)',
            lineHeight: 1.5,
          }}
        >
          <strong style={{ color: 'var(--text-secondary)' }}>Como funciona o Leitner:</strong>
          {' '}Questões nunca vistas têm prioridade máxima. Depois, vêm as erradas (balde 1, revisão em 1 dia),
          em progresso (balde 2, 3 dias) e corretas (balde 3, 7 dias). Assim você treina exatamente o que precisa.
        </motion.div>
      )}
    </>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

type Mode = 'ai' | 'curated';

export default function SessionNew() {
  const { session } = useAuth();
  const [, navigate] = useLocation();

  const [activeMode, setActiveMode] = useState<Mode>('ai');

  // AI mode state
  const [aiSubject, setAiSubject]       = useState('');
  const [difficulty, setDifficulty]     = useState('');
  const [banca, setBanca]               = useState('');

  // Curated mode state
  const [discipline, setDiscipline]     = useState('');

  // Shared
  const [questionsCount, setQuestionsCount] = useState(4);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState<string | null>(null);

  const canStartAi      = !!aiSubject && !!difficulty && !!banca;
  const canStartCurated = !!discipline;
  const canStart        = activeMode === 'ai' ? canStartAi : canStartCurated;

  const handleStart = async () => {
    if (!canStart || !session) return;
    setError(null);
    setLoading(true);

    try {
      let body: Record<string, unknown>;

      if (activeMode === 'ai') {
        const subjectLabel = AI_SUBJECTS.find(s => s.id === aiSubject)?.label || aiSubject;
        body = { mode: 'ai', subject: subjectLabel, difficulty, questionsCount, banca };
      } else {
        body = { mode: 'curated', discipline, questionsCount };
      }

      const res = await fetch('/api/session-start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Erro ao iniciar sessão');
      }

      const data = await res.json();

      // Store questions for Session.tsx
      sessionStorage.setItem(`tv-questions-${data.session_id}`, JSON.stringify(data.questions));

      // For curated sessions, store the bank_question_map so Report.tsx can sync Leitner
      if (activeMode === 'curated' && data.bank_question_map) {
        sessionStorage.setItem(`tv-bank-map-${data.session_id}`, JSON.stringify(data.bank_question_map));
      }

      navigate(`/session/${data.session_id}`);
    } catch (err: any) {
      setError(err.message || 'Erro ao iniciar simulação');
      setLoading(false);
    }
  };

  if (loading) return <CinematicLoading mode={activeMode} />;

  return (
    <div className="session-new-page">
      <div className="session-new-intro">
        <p className="session-new-subtitle">Configure sua prova oral</p>
      </div>

      {/* Mode tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 32, borderBottom: '1px solid var(--border)' }}>
        {([
          { id: 'ai',      label: '⚡ Gerada por IA',   desc: 'Questões únicas geradas pelo Gemini' },
          { id: 'curated', label: '📚 Banco Curado',     desc: 'Questões reais + Leitner' },
        ] as { id: Mode; label: string; desc: string }[]).map(tab => (
          <button
            key={tab.id}
            onClick={() => { setActiveMode(tab.id); setError(null); }}
            className="cursor-pointer"
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 2,
              padding: '10px 20px 14px',
              background: 'none',
              border: 'none',
              color: activeMode === tab.id ? 'var(--text-primary)' : 'var(--text-dim)',
              cursor: 'pointer',
              transition: 'color 0.18s',
            }}
          >
            <span style={{ fontWeight: 600, fontSize: '0.92rem', letterSpacing: '0.02em' }}>
              {tab.label}
            </span>
            <span style={{ fontSize: '0.72rem', opacity: 0.7 }}>{tab.desc}</span>
            {activeMode === tab.id && (
              <motion.div
                layoutId="mode-underline"
                style={{
                  position: 'absolute',
                  bottom: 0, left: 0, right: 0,
                  height: 2,
                  background: 'var(--primary)',
                  borderRadius: 2,
                }}
              />
            )}
          </button>
        ))}
      </div>

      <div className="session-new-content">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeMode}
            initial={{ opacity: 0, x: activeMode === 'ai' ? -16 : 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: activeMode === 'ai' ? 16 : -16 }}
            transition={{ duration: 0.22 }}
          >
            {activeMode === 'ai' ? (
              <AiModeConfig
                subject={aiSubject}       setSubject={setAiSubject}
                difficulty={difficulty}   setDifficulty={setDifficulty}
                banca={banca}             setBanca={setBanca}
                questionsCount={questionsCount} setQuestionsCount={setQuestionsCount}
              />
            ) : (
              <CuratedModeConfig
                discipline={discipline}         setDiscipline={setDiscipline}
                questionsCount={questionsCount} setQuestionsCount={setQuestionsCount}
              />
            )}
          </motion.div>
        </AnimatePresence>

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
          style={{ marginTop: 32 }}
        >
          Iniciar Simulação
        </motion.button>
      </div>
    </div>
  );
}
