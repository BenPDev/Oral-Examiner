import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot, LibraryBig, Scale, Search, FileText, Zap, Landmark, Brain,
  CheckCircle2, AlertTriangle, ChevronRight, Play,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useDisciplines } from '../hooks/useQuestionBank';

// ─── Static data ──────────────────────────────────────────────────────────────

const AI_SUBJECTS = [
  { id: 'direito-penal',          label: 'Direito Penal',          Icon: Scale,    desc: 'CP, crimes em espécie, teoria do crime' },
  { id: 'processo-penal',         label: 'Processo Penal',         Icon: Search,   desc: 'CPP, prisões, provas, recursos' },
  { id: 'direito-constitucional', label: 'Direito Constitucional', Icon: FileText, desc: 'CF/88, direitos fundamentais, controle' },
  { id: 'legislacao-especial',    label: 'Legislação Especial',    Icon: Zap,      desc: 'Lei de Drogas, ECA, Desarmamento' },
  { id: 'direito-administrativo', label: 'Direito Administrativo', Icon: Landmark, desc: 'Atos administrativos, licitação, servidores' },
  { id: 'criminologia',           label: 'Criminologia',           Icon: Brain,    desc: 'Teorias do crime, vitimologia, prevenção' },
];

const DIFFICULTIES = [
  { id: 'Padrão',     label: 'Padrão',     desc: 'Nível médio, conceitos fundamentais',    color: '#2D9B5A' },
  { id: 'Difícil',    label: 'Difícil',    desc: 'Casos complexos, jurisprudência avançada', color: '#F4A261' },
  { id: 'Banca Real', label: 'Banca Real', desc: 'Simulação fiel de bancas examinadoras',  color: '#E63946' },
];

const BANCAS = [
  { id: 'CESPE',        label: 'CESPE' },
  { id: 'FCC',          label: 'FCC' },
  { id: 'VUNESP',       label: 'VUNESP' },
  { id: 'FUNDEP',       label: 'FUNDEP' },
  { id: 'Banca Própria', label: 'Banca Própria' },
];

const QUESTION_COUNTS = [3, 4, 5, 6, 8, 10];

// Loading stages
const LOADING_STAGES_AI = [
  { label: 'Verificando credenciais da banca...', icon: '🔐' },
  { label: 'Consultando legislação brasileira...', icon: '📚' },
  { label: 'Formulando questões jurídicas...',     icon: '⚖' },
  { label: 'Preparando sala de audiência...',      icon: '🏛' },
];

const LOADING_STAGES_CURATED = [
  { label: 'Consultando banco de questões...',      icon: '📚' },
  { label: 'Aplicando algoritmo Leitner...',        icon: '🎯' },
  { label: 'Selecionando questões prioritárias...', icon: '⚖' },
  { label: 'Preparando sala de audiência...',       icon: '🏛' },
];

const LEGAL_TIPS = [
  'O princípio da legalidade penal exige lei anterior que defina o crime — art. 5º, XXXIX, CF/88.',
  'A prisão em flagrante deve ser comunicada ao juiz em até 24h — art. 310, CPP.',
  'O inquérito policial é presidido pelo Delegado de Polícia, bacharel em Direito — art. 2º, Lei 12.830/13.',
  'O contraditório e a ampla defesa são garantias do processo, não do IP — Súmula Vinculante 14.',
  'A Lei de Drogas (11.343/06) adotou a teoria tripartite: tráfico, uso e porte distintos.',
  'Confissão tem valor relativo — deve ser cotejada com outros elementos (art. 197, CPP).',
  'A denúncia anônima, sozinha, não autoriza busca e apreensão — exige diligências prévias.',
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

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({ num, title }: { num: string; title: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
      <span style={{
        fontFamily: 'var(--font-title)', color: 'var(--text-dim)',
        fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.06em',
      }}>{num}</span>
      <div style={{ height: 1, flex: 1, background: 'var(--border)' }} />
      <span style={{
        fontFamily: 'var(--font-title)', color: 'var(--text-muted)',
        fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.12em',
      }}>{title}</span>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

type Mode = 'ai' | 'curated';

export default function SessionNew() {
  const { session } = useAuth();
  const [, navigate] = useLocation();

  const [activeMode, setActiveMode]     = useState<Mode>('ai');
  const [aiSubject, setAiSubject]       = useState('');
  const [difficulty, setDifficulty]     = useState('');
  const [banca, setBanca]               = useState('');
  const [discipline, setDiscipline]     = useState('');
  const [questionsCount, setQuestionsCount] = useState(4);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState<string | null>(null);

  const { data: disciplines, isLoading: disciplinesLoading } = useDisciplines();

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
      sessionStorage.setItem(`tv-questions-${data.session_id}`, JSON.stringify(data.questions));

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

  // Derived summary values
  const summarySubject = activeMode === 'ai'
    ? (AI_SUBJECTS.find(s => s.id === aiSubject)?.label || null)
    : (disciplines?.find(d => d.slug === discipline)?.label || null);

  const summaryDifficulty = difficulty || null;
  const summaryBanca      = banca || null;

  return (
    <div style={{ display: 'flex', minHeight: '100%', background: 'var(--bg)' }}>

      {/* ── Left: Configurator ──────────────────────────────────────────────── */}
      <div style={{
        flex: '0 0 60%', borderRight: '1px solid var(--border)',
        overflowY: 'auto', height: 'calc(100vh - 60px)',
      }}>
        <div style={{ maxWidth: 560, margin: '0 auto', padding: '48px 40px 80px' }}>

          {/* Breadcrumb */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 28 }}>
            <span style={{ fontFamily: 'var(--font-title)', color: 'var(--text-dim)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Área do Candidato
            </span>
            <ChevronRight size={11} color="var(--text-dim)" />
            <span style={{ fontFamily: 'var(--font-title)', color: 'var(--text-muted)', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Nova Simulação
            </span>
          </div>

          <h1 style={{ fontFamily: 'var(--font-title)', fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-high)', marginBottom: 8 }}>
            Configure seu exame
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 40, lineHeight: 1.6 }}>
            Defina os parâmetros da sua sessão de arguição oral.
          </p>

          {/* ── Mode selector ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 40 }}>
            {([
              { id: 'ai'      as Mode, Icon: Bot,        label: 'Gerada por IA',   sub: 'Questões únicas via Gemini' },
              { id: 'curated' as Mode, Icon: LibraryBig, label: 'Banco Curado',    sub: 'Questões reais + Leitner' },
            ]).map(({ id, Icon, label, sub }) => {
              const active = activeMode === id;
              return (
                <motion.button
                  key={id}
                  onClick={() => { setActiveMode(id); setError(null); }}
                  whileTap={{ scale: 0.98 }}
                  style={{
                    textAlign: 'left', padding: '18px 18px', border: '1px solid',
                    borderColor: active ? 'rgba(230,57,70,0.35)' : 'var(--border)',
                    borderLeft: active ? '3px solid var(--primary-red)' : '1px solid var(--border)',
                    background: active ? 'rgba(230,57,70,0.04)' : 'var(--surface-low)',
                    cursor: 'pointer', transition: 'all 0.18s', width: '100%',
                  }}
                >
                  <div style={{
                    width: 30, height: 30, borderRadius: '50%', marginBottom: 10,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: active ? 'rgba(230,57,70,0.12)' : 'rgba(240,240,240,0.06)',
                    color: active ? 'var(--primary-red)' : 'var(--text-muted)',
                  }}>
                    <Icon size={15} />
                  </div>
                  <div style={{ fontFamily: 'var(--font-title)', fontWeight: 600, fontSize: '0.88rem', color: active ? 'var(--text-high)' : 'var(--text-muted)', marginBottom: 3 }}>
                    {label}
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-dim)', lineHeight: 1.4 }}>
                    {sub}
                  </div>
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeMode}
              initial={{ opacity: 0, x: activeMode === 'ai' ? -12 : 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >

              {/* ── 01 Área do Direito / Matéria ── */}
              <div style={{ marginBottom: 36 }}>
                <SectionHeader num="01" title={activeMode === 'ai' ? 'Área do Direito' : 'Matéria'} />

                {activeMode === 'ai' ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    {AI_SUBJECTS.map(({ id, label, Icon }) => {
                      const active = aiSubject === id;
                      return (
                        <motion.button
                          key={id}
                          onClick={() => setAiSubject(id)}
                          whileTap={{ scale: 0.97 }}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 10, padding: '11px 13px',
                            border: '1px solid',
                            borderColor: active ? 'rgba(230,57,70,0.22)' : 'var(--border)',
                            borderLeft: active ? '3px solid var(--primary-red)' : '1px solid var(--border)',
                            background: active ? 'rgba(230,57,70,0.05)' : 'transparent',
                            cursor: 'pointer', transition: 'all 0.14s', textAlign: 'left',
                          }}
                        >
                          <span style={{ color: active ? 'var(--primary-red)' : 'var(--text-dim)', flexShrink: 0 }}>
                            <Icon size={14} />
                          </span>
                          <span style={{ fontSize: '0.8rem', fontWeight: 500, color: active ? 'var(--text-high)' : 'var(--text-muted)' }}>
                            {label}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                ) : disciplinesLoading ? (
                  <div style={{ color: 'var(--text-dim)', fontSize: '0.85rem', padding: '8px 0' }}>
                    Carregando matérias...
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    {(disciplines ?? []).map(d => {
                      const active = discipline === d.slug;
                      const disabled = d.question_count === 0;
                      return (
                        <motion.button
                          key={d.slug}
                          onClick={() => !disabled && setDiscipline(d.slug)}
                          whileTap={!disabled ? { scale: 0.97 } : {}}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 10, padding: '11px 13px',
                            border: '1px solid',
                            borderColor: active ? 'rgba(230,57,70,0.22)' : 'var(--border)',
                            borderLeft: active ? '3px solid var(--primary-red)' : '1px solid var(--border)',
                            background: active ? 'rgba(230,57,70,0.05)' : 'transparent',
                            cursor: disabled ? 'not-allowed' : 'pointer',
                            opacity: disabled ? 0.45 : 1, transition: 'all 0.14s', textAlign: 'left',
                          }}
                        >
                          <span style={{ fontSize: '1rem', flexShrink: 0 }}>{d.icon}</span>
                          <div>
                            <div style={{ fontSize: '0.8rem', fontWeight: 500, color: active ? 'var(--text-high)' : 'var(--text-muted)' }}>
                              {d.label}
                            </div>
                            {disabled && (
                              <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)', marginTop: 1 }}>em breve</div>
                            )}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ── 02 Dificuldade (AI only) ── */}
              {activeMode === 'ai' && (
                <div style={{ marginBottom: 36 }}>
                  <SectionHeader num="02" title="Nível de Dificuldade" />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {DIFFICULTIES.map(d => {
                      const active = difficulty === d.id;
                      return (
                        <motion.button
                          key={d.id}
                          onClick={() => setDifficulty(d.id)}
                          whileTap={{ scale: 0.98 }}
                          style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            padding: '13px 15px', border: '1px solid',
                            borderColor: active ? 'rgba(240,240,240,0.1)' : 'var(--border)',
                            borderLeft: active ? ('3px solid ' + d.color) : '1px solid var(--border)',
                            background: active ? 'var(--surface-low)' : 'transparent',
                            cursor: 'pointer', transition: 'all 0.14s', textAlign: 'left', width: '100%',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '0.83rem', fontWeight: 600, color: 'var(--text-high)', marginBottom: 2 }}>
                              {d.label}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>{d.desc}</div>
                          </div>
                          {active && <CheckCircle2 size={14} color={d.color} />}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── 03 Banca (AI only) ── */}
              {activeMode === 'ai' && (
                <div style={{ marginBottom: 36 }}>
                  <SectionHeader num="03" title="Banca Examinadora" />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                    {BANCAS.map(b => {
                      const active = banca === b.id;
                      return (
                        <motion.button
                          key={b.id}
                          onClick={() => setBanca(b.id)}
                          whileTap={{ scale: 0.96 }}
                          style={{
                            padding: '7px 16px',
                            fontFamily: 'var(--font-title)', fontSize: '0.73rem', fontWeight: 600,
                            letterSpacing: '0.06em', textTransform: 'uppercase',
                            border: '1px solid', cursor: 'pointer', transition: 'all 0.14s',
                            borderColor: active ? 'var(--primary-red)' : 'rgba(240,240,240,0.1)',
                            background: active ? 'rgba(230,57,70,0.08)' : 'transparent',
                            color: active ? 'var(--primary-red)' : 'var(--text-muted)',
                          }}
                        >
                          {b.label}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── 04/02 Número de questões ── */}
              <div style={{ marginBottom: 36 }}>
                <SectionHeader num={activeMode === 'ai' ? '04' : '02'} title="Volume da Sessão" />
                <div style={{ display: 'flex', gap: 7 }}>
                  {QUESTION_COUNTS.map(n => {
                    const active = questionsCount === n;
                    return (
                      <motion.button
                        key={n}
                        onClick={() => setQuestionsCount(n)}
                        whileTap={{ scale: 0.95 }}
                        style={{
                          flex: 1, padding: '13px 0', textAlign: 'center',
                          fontFamily: 'var(--font-title)', fontSize: '1rem', fontWeight: 700,
                          border: '1px solid', cursor: 'pointer', transition: 'all 0.14s',
                          borderColor: active ? 'var(--primary-red)' : 'var(--border)',
                          background: active ? 'var(--surface-mid)' : 'transparent',
                          color: active ? 'var(--text-high)' : 'var(--text-dim)',
                        }}
                      >
                        {n}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

            </motion.div>
          </AnimatePresence>

          {error && (
            <motion.div
              className="form-error"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {error}
            </motion.div>
          )}
        </div>
      </div>

      {/* ── Right: Summary Panel ────────────────────────────────────────────── */}
      <div style={{
        flex: '0 0 40%', background: 'var(--surface-low)',
        height: 'calc(100vh - 60px)', position: 'sticky', top: 60,
        display: 'flex', flexDirection: 'column',
        borderLeft: '1px solid var(--border)',
      }}>
        <div style={{ padding: '48px 32px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>

          <div>
            <h2 style={{
              fontFamily: 'var(--font-title)', fontSize: '1rem', fontWeight: 700,
              marginBottom: 28, display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-high)',
            }}>
              <div style={{ width: 3, height: 18, background: 'var(--primary-red)', borderRadius: 2, flexShrink: 0 }} />
              Resumo da Simulação
            </h2>

            {/* Summary rows */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {[
                {
                  label: 'Modo',
                  value: activeMode === 'ai' ? 'Gerada por IA' : 'Banco Curado',
                  sub: activeMode === 'ai' ? 'Síntese dinâmica' : 'Algoritmo Leitner',
                  filled: true,
                },
                {
                  label: activeMode === 'ai' ? 'Área do Direito' : 'Matéria',
                  value: summarySubject || '—',
                  sub: null,
                  filled: !!summarySubject,
                },
                ...(activeMode === 'ai' ? [
                  { label: 'Dificuldade', value: summaryDifficulty || '—', sub: null, filled: !!summaryDifficulty },
                  { label: 'Banca',       value: summaryBanca || '—',      sub: null, filled: !!summaryBanca },
                ] : []),
              ].map((row, i) => (
                <div key={i} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                  padding: '14px 0', borderBottom: '1px solid rgba(240,240,240,0.05)',
                }}>
                  <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-dim)', fontWeight: 500 }}>
                    {row.label}
                  </span>
                  <div style={{ textAlign: 'right', maxWidth: '58%' }}>
                    <div style={{ fontSize: '0.83rem', fontWeight: 600, color: row.filled ? 'var(--text-high)' : 'var(--text-dim)' }}>
                      {row.value}
                    </div>
                    {row.sub && (
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', marginTop: 2 }}>{row.sub}</div>
                    )}
                  </div>
                </div>
              ))}

              {/* Questões — big number */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 0' }}>
                <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-dim)', fontWeight: 500 }}>
                  Extensão
                </span>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                  <motion.span
                    key={questionsCount}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{ fontFamily: 'var(--font-title)', fontSize: '2.4rem', fontWeight: 800, color: 'var(--text-high)', lineHeight: 1 }}
                  >
                    {questionsCount}
                  </motion.span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>questões</span>
                </div>
              </div>
            </div>
          </div>

          {/* CTA */}
          <div>
            <div style={{
              background: 'var(--surface-mid)', border: '1px solid var(--border)',
              padding: '12px 14px', marginBottom: 16,
              display: 'flex', gap: 9, alignItems: 'flex-start',
            }}>
              <AlertTriangle size={13} color="#F4A261" style={{ marginTop: 2, flexShrink: 0 }} />
              <p style={{ fontSize: '0.72rem', color: 'var(--text-dim)', lineHeight: 1.6, margin: 0 }}>
                O ambiente será bloqueado após o início. Prepare seu microfone para a captura e transcrição.
              </p>
            </div>

            <motion.button
              onClick={handleStart}
              disabled={!canStart}
              whileHover={canStart ? { scale: 1.01 } : {}}
              whileTap={canStart ? { scale: 0.98 } : {}}
              style={{
                width: '100%',
                background: canStart ? 'var(--primary-red)' : 'var(--surface-mid)',
                color: canStart ? '#fff' : 'var(--text-dim)',
                border: canStart ? 'none' : '1px solid var(--border)',
                padding: '16px 20px', cursor: canStart ? 'pointer' : 'not-allowed',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                transition: 'all 0.2s',
                boxShadow: canStart ? '0 0 24px rgba(230,57,70,0.18)' : 'none',
                fontFamily: 'var(--font-title)',
              }}
            >
              <span style={{ fontSize: '0.88rem', fontWeight: 700, letterSpacing: '0.04em' }}>
                {canStart ? 'Iniciar Simulação' : 'Complete as seleções'}
              </span>
              <Play size={17} style={{ fill: canStart ? '#fff' : 'var(--text-dim)', flexShrink: 0 }} />
            </motion.button>
          </div>
        </div>
      </div>

    </div>
  );
}
