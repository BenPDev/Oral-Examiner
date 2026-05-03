import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../hooks/useAuth';
import {
  useEvaluation,
  useSessionMeta,
  useInvalidateSessions,
  type Evaluation,
  type TurnAnalysis,
  type StudyAgendaItem,
  type SessionMeta,
} from '../hooks/useSessions';

// ── Motion variants ───────────────────────────────────────────────────────────

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.38, ease: [0.16, 1, 0.3, 1] as any } },
};

// ── Design tokens ─────────────────────────────────────────────────────────────

const T = {
  red:    '#E63946',
  green:  '#10B981',
  amber:  '#F4A261',
  crimson:'#EF4444',
  dimText:'rgba(240,240,240,0.45)',
  border: 'rgba(240,240,240,0.07)',
  card:   'rgba(255,255,255,0.03)',
  cardHover: 'rgba(255,255,255,0.055)',
};

function scoreColor(s: number) {
  return s >= 7 ? T.green : s >= 5 ? T.amber : T.crimson;
}

function performanceTier(score: number): { label: string; color: string; bg: string } {
  if (score >= 7) return { label: 'APROVADO', color: T.green, bg: 'rgba(16,185,129,0.1)' };
  if (score >= 5) return { label: 'EM DESENVOLVIMENTO', color: T.amber, bg: 'rgba(244,162,97,0.1)' };
  return { label: 'REPROVADO', color: T.crimson, bg: 'rgba(239,68,68,0.1)' };
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function estimateDuration(meta: SessionMeta): string | null {
  if (!meta.completed_at || !meta.created_at) return null;
  const mins = Math.round(
    (new Date(meta.completed_at).getTime() - new Date(meta.created_at).getTime()) / 60000
  );
  if (mins < 1) return null;
  return `~${mins} min`;
}

// ── Loading screen ────────────────────────────────────────────────────────────

function LoadingScreen({ generating }: { generating: boolean }) {
  const steps = [
    'Analisando fundamentação jurídica...',
    'Verificando citações de legislação...',
    'Identificando omissões críticas...',
    'Comparando com gabaritos oficiais...',
    'Elaborando agenda de estudos...',
    'Gerando laudo analítico...',
  ];
  const [stepIndex, setStepIndex] = useState(0);
  useEffect(() => {
    if (!generating) return;
    const id = setInterval(() => setStepIndex(i => (i + 1) % steps.length), 1600);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generating]);

  return (
    <div className="analytical-loading">
      <div className="grain-overlay" />
      <motion.div className="analytical-content" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <div className="oracle-icon">⚖</div>
        <h2 className="oracle-title">Oracle Jurídico</h2>
        <p className="oracle-subtitle">
          {generating ? 'Elaborando laudo de desempenho' : 'Carregando relatório...'}
        </p>
        {generating && (
          <>
            <div className="oracle-steps">
              {steps.map((step, i) => (
                <div key={i} className={`oracle-step ${i === stepIndex ? 'active' : i < stepIndex ? 'done' : ''}`}>
                  <span className="step-dot">{i < stepIndex ? '✓' : i === stepIndex ? '▶' : '○'}</span>
                  <span className="step-text">{step}</span>
                </div>
              ))}
            </div>
            <div className="oracle-bar-track">
              <motion.div
                className="oracle-bar-fill"
                animate={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}

// ── Leitner sync badge ────────────────────────────────────────────────────────

function LeitnerSyncBadge({ synced }: { synced: boolean }) {
  if (!synced) return null;
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '3px 10px', borderRadius: 4,
        background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)',
        color: T.green, fontSize: '0.7rem', letterSpacing: '0.06em', fontWeight: 600,
      }}
    >
      ✓ LEITNER ATUALIZADO
    </motion.span>
  );
}

// ── Section divider ───────────────────────────────────────────────────────────

function SectionDivider({ label }: { label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
      <span style={{
        fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.14em',
        color: T.red, fontFamily: 'JetBrains Mono, monospace',
      }}>
        {label}
      </span>
      <div style={{ flex: 1, height: 1, background: T.border }} />
    </div>
  );
}

// ── Score gauge ───────────────────────────────────────────────────────────────

function ScoreGauge({ score }: { score: number }) {
  const color = scoreColor(score);
  const tier  = performanceTier(score);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
      <motion.div
        style={{
          width: 120, height: 120, borderRadius: '50%',
          border: `3px solid ${color}`,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          boxShadow: `0 0 32px ${color}22`,
        }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1, type: 'spring', stiffness: 200 }}
      >
        <motion.span
          style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '2.2rem', fontWeight: 700, color, lineHeight: 1 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 }}
        >
          {score.toFixed(1)}
        </motion.span>
        <span style={{ fontSize: '0.7rem', color: T.dimText, marginTop: 2 }}>/10</span>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        style={{
          padding: '4px 14px', borderRadius: 4,
          background: tier.bg, border: `1px solid ${tier.color}33`,
          color: tier.color, fontSize: '0.65rem', fontWeight: 700,
          letterSpacing: '0.12em', fontFamily: 'JetBrains Mono, monospace',
        }}
      >
        {tier.label}
      </motion.div>
    </div>
  );
}

// ── Competency bar ────────────────────────────────────────────────────────────

function CompetencyBar({ label, score, index }: { label: string; score: number; index: number }) {
  const color = scoreColor(score);
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 5 }}>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', maxWidth: '80%' }}>{label}</span>
        <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.75rem', color, flexShrink: 0 }}>
          {score.toFixed(1)}
        </span>
      </div>
      <div style={{ height: 3, background: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' }}>
        <motion.div
          style={{ height: '100%', background: color, borderRadius: 2 }}
          initial={{ width: 0 }}
          animate={{ width: `${(score / 10) * 100}%` }}
          transition={{ duration: 0.9, ease: 'easeOut', delay: 0.2 + index * 0.08 }}
        />
      </div>
    </div>
  );
}

// ── Insight card ──────────────────────────────────────────────────────────────

const insightConfig = {
  strength:         { color: T.green,  icon: '✓', label: 'Acerto' },
  weakness:         { color: T.amber,  icon: '△', label: 'Lacuna' },
  critical_omission:{ color: T.crimson,icon: '✕', label: 'Omissão Crítica' },
};

function InsightCard({ type, text }: { type: keyof typeof insightConfig; text: string }) {
  const cfg = insightConfig[type];
  return (
    <motion.div
      variants={fadeUp}
      style={{
        padding: '14px 16px',
        background: T.card,
        border: `1px solid ${T.border}`,
        borderLeft: `3px solid ${cfg.color}`,
        borderRadius: 6,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span style={{ color: cfg.color, fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.08em' }}>
          {cfg.icon} {cfg.label.toUpperCase()}
        </span>
      </div>
      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{text}</p>
    </motion.div>
  );
}

// ── Question accordion ────────────────────────────────────────────────────────

function QuestionCard({ turn, isOpen, onToggle }: {
  turn: TurnAnalysis;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const color = scoreColor(turn.score);

  return (
    <motion.div
      variants={fadeUp}
      style={{
        border: `1px solid ${isOpen ? T.border : T.border}`,
        borderRadius: 8,
        overflow: 'hidden',
        background: isOpen ? T.cardHover : T.card,
        transition: 'background 0.2s',
      }}
    >
      {/* Header (always visible) */}
      <button
        onClick={onToggle}
        className="cursor-pointer"
        style={{
          width: '100%', display: 'flex', alignItems: 'center',
          gap: 14, padding: '14px 18px',
          background: 'none', border: 'none', textAlign: 'left',
          cursor: 'pointer',
        }}
      >
        <span style={{
          fontFamily: 'JetBrains Mono, monospace', fontSize: '0.65rem',
          color: T.dimText, letterSpacing: '0.08em', flexShrink: 0,
          minWidth: 28,
        }}>
          Q{turn.turn_number}
        </span>
        <span style={{ flex: 1, fontSize: '0.83rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
          {turn.topic || `Questão ${turn.turn_number}`}
        </span>
        <span style={{
          fontFamily: 'JetBrains Mono, monospace', fontSize: '0.9rem',
          fontWeight: 700, color, flexShrink: 0,
        }}>
          {turn.score.toFixed(1)}
        </span>
        <span style={{ color: T.dimText, fontSize: '0.75rem', flexShrink: 0, transition: 'transform 0.2s',
          transform: isOpen ? 'rotate(90deg)' : 'none' }}>
          ›
        </span>
      </button>

      {/* Expanded body */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{ padding: '0 18px 20px', borderTop: `1px solid ${T.border}` }}>

              {/* Question text */}
              <div style={{ marginTop: 16, marginBottom: 14 }}>
                <p style={{
                  margin: 0, fontSize: '0.83rem',
                  color: 'var(--text-primary)', lineHeight: 1.7,
                  fontStyle: 'italic', opacity: 0.8,
                }}>
                  "{turn.question_text}"
                </p>
              </div>

              {/* Argumentation structure */}
              {turn.argumentation_structure && (
                <div style={{ marginBottom: 16, padding: '10px 14px',
                  background: 'rgba(255,255,255,0.03)', borderRadius: 5,
                  borderLeft: `2px solid rgba(240,240,240,0.15)` }}>
                  <span style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em',
                    color: T.dimText, display: 'block', marginBottom: 4 }}>
                    ESTRUTURA ARGUMENTATIVA
                  </span>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                    {turn.argumentation_structure}
                  </p>
                </div>
              )}

              {/* Feedback */}
              <p style={{ margin: '0 0 16px', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                {turn.feedback}
              </p>

              {/* Key points grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                {turn.key_points_hit.length > 0 && (
                  <div>
                    <span style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em',
                      color: T.green, display: 'block', marginBottom: 8 }}>
                      ✓ PONTOS ACERTADOS
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {turn.key_points_hit.map((p, i) => (
                        <div key={i} style={{ fontSize: '0.78rem', color: 'var(--text-secondary)',
                          padding: '4px 8px', background: 'rgba(16,185,129,0.06)',
                          borderRadius: 4, lineHeight: 1.5 }}>
                          {p}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {turn.key_points_missed.length > 0 && (
                  <div>
                    <span style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em',
                      color: T.crimson, display: 'block', marginBottom: 8 }}>
                      ✕ PONTOS OMITIDOS
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {turn.key_points_missed.map((p, i) => (
                        <div key={i} style={{ fontSize: '0.78rem', color: 'var(--text-secondary)',
                          padding: '4px 8px', background: 'rgba(239,68,68,0.06)',
                          borderRadius: 4, lineHeight: 1.5 }}>
                          {p}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Doctrine references */}
              {turn.doctrine_references && turn.doctrine_references.length > 0 && (
                <div style={{ padding: '10px 14px', background: 'rgba(230,57,70,0.04)',
                  border: `1px solid rgba(230,57,70,0.15)`, borderRadius: 5 }}>
                  <span style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em',
                    color: T.red, display: 'block', marginBottom: 8 }}>
                    REFERÊNCIAS PARA ESTUDO
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {turn.doctrine_references.map((ref, i) => (
                      <span key={i} style={{
                        fontSize: '0.72rem', padding: '3px 8px',
                        background: 'rgba(230,57,70,0.08)', borderRadius: 3,
                        color: 'var(--text-secondary)',
                        fontFamily: 'JetBrains Mono, monospace',
                      }}>
                        {ref}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Study agenda ──────────────────────────────────────────────────────────────

const agendaConfig = {
  alta:  { color: T.crimson, dot: '●', label: 'ALTA PRIORIDADE' },
  media: { color: T.amber,   dot: '●', label: 'MÉDIA PRIORIDADE' },
  baixa: { color: T.green,   dot: '●', label: 'BAIXA PRIORIDADE' },
};

function AgendaItem({ item, index }: { item: StudyAgendaItem; index: number }) {
  const cfg = agendaConfig[item.priority];
  return (
    <motion.div
      variants={fadeUp}
      style={{ padding: '16px 18px', background: T.card,
        border: `1px solid ${T.border}`, borderRadius: 6, borderLeft: `3px solid ${cfg.color}` }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <span style={{ color: cfg.color, fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em' }}>
          {cfg.dot} {cfg.label}
        </span>
        <span style={{ color: T.dimText, fontSize: '0.65rem',
          fontFamily: 'JetBrains Mono, monospace' }}>
          #{String(index + 1).padStart(2, '0')}
        </span>
      </div>
      <h4 style={{ margin: '0 0 6px', fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 600 }}>
        {item.topico}
      </h4>
      <p style={{ margin: '0 0 12px', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
        {item.descricao}
      </p>
      {item.referencias && item.referencias.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {item.referencias.map((ref, i) => (
            <span key={i} style={{
              fontSize: '0.7rem', padding: '2px 8px',
              background: `${cfg.color}0f`, border: `1px solid ${cfg.color}25`,
              borderRadius: 3, color: 'var(--text-secondary)',
              fontFamily: 'JetBrains Mono, monospace',
            }}>
              {ref}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
}

// ── Main report content ───────────────────────────────────────────────────────

function ReportContent({
  evaluation, meta, onNew, onHistory, onDashboard, leitnerSynced,
}: {
  evaluation:    Evaluation;
  meta:          SessionMeta | undefined;
  onNew:         () => void;
  onHistory:     () => void;
  onDashboard:   () => void;
  leitnerSynced: boolean;
}) {
  const [openTurn, setOpenTurn] = useState<number | null>(null);

  const tier     = performanceTier(evaluation.final_score);
  const duration = meta ? estimateDuration(meta) : null;
  const isCurated = !!meta?.discipline;

  const orderedAgenda = [...(evaluation.study_agenda ?? [])].sort((a, b) => {
    const order = { alta: 0, media: 1, baixa: 2 };
    return order[a.priority] - order[b.priority];
  });

  return (
    <motion.div
      className="report-page"
      variants={container}
      initial="hidden"
      animate="show"
      style={{ maxWidth: 900, margin: '0 auto' }}
    >

      {/* ── 1. Laudo Header ───────────────────────────────────── */}
      <motion.div variants={fadeUp} style={{
        padding: '18px 22px',
        background: T.card,
        border: `1px solid ${T.border}`,
        borderRadius: 8,
        marginBottom: 24,
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <span style={{ fontSize: '0.6rem', fontWeight: 700, letterSpacing: '0.16em',
                color: T.dimText, fontFamily: 'JetBrains Mono, monospace' }}>
                LAUDO DE DESEMPENHO JURÍDICO
              </span>
              <LeitnerSyncBadge synced={leitnerSynced} />
            </div>
            <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {meta?.subject ?? 'Simulação'}
            </h1>
          </div>
          <div style={{
            fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem',
            color: T.dimText, textAlign: 'right', lineHeight: 1.8,
          }}>
            {meta && (
              <>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  <span style={{
                    fontSize: '0.65rem', fontWeight: 600, letterSpacing: '0.06em',
                    color: isCurated ? T.green : '#6B7FF0',
                    background: isCurated ? 'rgba(16,185,129,0.1)' : 'rgba(107,127,240,0.1)',
                    border: `1px solid ${isCurated ? 'rgba(16,185,129,0.25)' : 'rgba(107,127,240,0.25)'}`,
                    borderRadius: 3, padding: '1px 6px',
                  }}>
                    {isCurated ? 'BANCO CURADO' : 'GERADA POR IA'}
                  </span>
                  <span style={{ fontSize: '0.65rem', color: T.dimText,
                    background: 'rgba(255,255,255,0.04)', borderRadius: 3, padding: '1px 6px',
                    border: `1px solid ${T.border}` }}>
                    {meta.difficulty}
                  </span>
                </div>
                <div style={{ marginTop: 6 }}>
                  {formatDate(meta.created_at)}
                  {' · '}{meta.questions_count} questões
                  {duration && <>{' · '}{duration}</>}
                </div>
              </>
            )}
          </div>
        </div>
      </motion.div>

      {/* ── 2. Veredicto + Mapa de Competências ──────────────── */}
      <motion.div variants={fadeUp} style={{
        display: 'grid',
        gridTemplateColumns: 'auto 1fr',
        gap: 24,
        marginBottom: 24,
        alignItems: 'start',
      }}>
        {/* Left: Score */}
        <div style={{ padding: '22px 24px', background: T.card,
          border: `1px solid ${T.border}`, borderRadius: 8,
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16,
          minWidth: 180 }}>
          <ScoreGauge score={evaluation.final_score} />
          <p style={{
            margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)',
            lineHeight: 1.65, textAlign: 'center',
          }}>
            {evaluation.overall_feedback}
          </p>
        </div>

        {/* Right: Competency bars */}
        <div style={{ padding: '22px 24px', background: T.card,
          border: `1px solid ${T.border}`, borderRadius: 8 }}>
          <SectionDivider label="MAPA DE COMPETÊNCIAS" />
          {evaluation.turns_analysis.map((t, i) => (
            <CompetencyBar
              key={t.turn_number}
              label={t.topic || `Questão ${t.turn_number}`}
              score={t.score}
              index={i}
            />
          ))}
          {/* Average reference line */}
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px solid ${T.border}`,
            display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.68rem', color: T.dimText, letterSpacing: '0.08em' }}>MÉDIA GERAL</span>
            <span style={{
              fontFamily: 'JetBrains Mono, monospace', fontSize: '0.8rem',
              fontWeight: 700, color: scoreColor(evaluation.final_score),
            }}>
              {evaluation.final_score.toFixed(1)} / 10
            </span>
          </div>
        </div>
      </motion.div>

      {/* ── 3. Insights ───────────────────────────────────────── */}
      {evaluation.insights.length > 0 && (
        <motion.div variants={fadeUp} style={{ marginBottom: 24 }}>
          <SectionDivider label="ANÁLISE DE PONTOS" />
          <motion.div
            variants={container}
            style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
          >
            {evaluation.insights.map((insight, i) => (
              <InsightCard key={i} type={insight.type} text={insight.text} />
            ))}
          </motion.div>
        </motion.div>
      )}

      {/* ── 4. Per-question accordion ─────────────────────────── */}
      <motion.div variants={fadeUp} style={{ marginBottom: 24 }}>
        <SectionDivider label="ANÁLISE POR QUESTÃO" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {evaluation.turns_analysis.map(turn => (
            <QuestionCard
              key={turn.turn_number}
              turn={turn}
              isOpen={openTurn === turn.turn_number}
              onToggle={() => setOpenTurn(prev => prev === turn.turn_number ? null : turn.turn_number)}
            />
          ))}
        </div>
        <p style={{ marginTop: 10, fontSize: '0.72rem', color: T.dimText, textAlign: 'center' }}>
          Clique em cada questão para expandir a análise completa
        </p>
      </motion.div>

      {/* ── 5. Study agenda ───────────────────────────────────── */}
      {orderedAgenda.length > 0 && (
        <motion.div variants={fadeUp} style={{ marginBottom: 24 }}>
          <SectionDivider label="AGENDA DE ESTUDOS" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {orderedAgenda.map((item, i) => (
              <AgendaItem key={i} item={item} index={i} />
            ))}
          </div>
          <div style={{
            marginTop: 14, padding: '10px 16px',
            background: 'rgba(230,57,70,0.04)',
            border: `1px solid rgba(230,57,70,0.12)`,
            borderRadius: 6,
          }}>
            <p style={{ margin: 0, fontSize: '0.75rem', color: T.dimText, lineHeight: 1.6 }}>
              <strong style={{ color: 'var(--text-secondary)' }}>Como usar esta agenda:</strong>
              {' '}Estude os itens de alta prioridade antes da próxima simulação.
              Use o Banco Curado para praticar especificamente as matérias com maior déficit.
            </p>
          </div>
        </motion.div>
      )}

      {/* ── 6. Actions ────────────────────────────────────────── */}
      <motion.div
        variants={fadeUp}
        style={{ display: 'flex', gap: 12, flexWrap: 'wrap', paddingBottom: 40 }}
      >
        <button className="btn-primary cursor-pointer" onClick={onNew} style={{ flex: '1 1 auto' }}>
          Nova Simulação
        </button>
        <button className="btn-ghost cursor-pointer" onClick={onHistory}>
          Ver Histórico
        </button>
        <button className="btn-ghost cursor-pointer" onClick={onDashboard}>
          Dashboard
        </button>
      </motion.div>

    </motion.div>
  );
}

// ── Page component ────────────────────────────────────────────────────────────

export default function Report() {
  const { id: sessionId } = useParams<{ id: string }>();
  const [, navigate]      = useLocation();
  const { session }       = useAuth();
  const invalidateSessions = useInvalidateSessions();

  // ── Data fetching ─────────────────────────────────────────────────────────
  const { data: cachedEval, isLoading: cacheLoading, error: cacheError } = useEvaluation(sessionId);
  const { data: meta } = useSessionMeta(sessionId);

  // ── AI generation (first visit only) ─────────────────────────────────────
  const [generated, setGenerated]   = useState<Evaluation | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError]     = useState<string | null>(null);

  // ── Leitner sync ──────────────────────────────────────────────────────────
  const [leitnerSynced, setLeitnerSynced] = useState(false);
  const leitnerSyncedRef = useRef(false);

  const syncLeitner = useCallback(async (evaluation: Evaluation) => {
    if (!session || !sessionId || leitnerSyncedRef.current) return;

    const raw = sessionStorage.getItem(`tv-bank-map-${sessionId}`);
    if (!raw) return;

    let bankMap: Record<string, string>;
    try { bankMap = JSON.parse(raw); }
    catch { return; }
    if (!Object.keys(bankMap).length) return;

    let sessionQuestions: Array<{ id: string; order_index: number }> = [];
    try {
      const storedQs = sessionStorage.getItem(`tv-questions-${sessionId}`);
      if (storedQs) sessionQuestions = JSON.parse(storedQs);
    } catch { /* no-op */ }

    const turnToBankId: Record<number, string> = {};
    for (const sq of sessionQuestions) {
      const bankId = bankMap[sq.id];
      if (bankId) turnToBankId[sq.order_index] = bankId;
    }

    leitnerSyncedRef.current = true;

    await Promise.all(
      evaluation.turns_analysis
        .filter(t => turnToBankId[t.turn_number])
        .map(t =>
          fetch(`/api/question-bank/${turnToBankId[t.turn_number]}/progress`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({ score: t.score }),
          }).catch(() => {})
        )
    );

    sessionStorage.removeItem(`tv-bank-map-${sessionId}`);
    setLeitnerSynced(true);
  }, [session, sessionId]);

  // ── Generate evaluation (first time) ─────────────────────────────────────
  useEffect(() => {
    if (cacheLoading || cachedEval !== null || !session || !sessionId) return;
    let cancelled = false;
    setGenerating(true);

    fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ session_id: sessionId }),
    })
      .then(r => { if (!r.ok) throw new Error(`Erro ${r.status}`); return r.json(); })
      .then(data => {
        if (cancelled) return;
        if (data.error) throw new Error(data.error);
        const withAgenda = { ...data, study_agenda: data.study_agenda ?? [] };
        setGenerated(withAgenda);
        invalidateSessions();
        syncLeitner(withAgenda);
      })
      .catch(err => { if (!cancelled) setGenError(err.message); })
      .finally(() => { if (!cancelled) setGenerating(false); });

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheLoading, cachedEval, sessionId, session?.access_token]);

  // Sync Leitner on cache re-visit
  useEffect(() => {
    if (cachedEval) syncLeitner(cachedEval);
  }, [cachedEval, syncLeitner]);

  const evaluation = cachedEval ?? generated;
  const loading    = cacheLoading || generating;
  const error      = (cacheError as Error)?.message || genError;

  if (loading) return <LoadingScreen generating={generating} />;

  if (error || !evaluation) {
    return (
      <div className="report-error-wrap">
        <p style={{ color: 'var(--text-dim)', marginBottom: 16 }}>{error || 'Avaliação não encontrada.'}</p>
        <button className="btn-primary cursor-pointer" onClick={() => navigate('/historico')}>
          Voltar ao Histórico
        </button>
      </div>
    );
  }

  return (
    <ReportContent
      evaluation={evaluation}
      meta={meta}
      onNew={() => navigate('/session/new')}
      onHistory={() => navigate('/historico')}
      onDashboard={() => navigate('/dashboard')}
      leitnerSynced={leitnerSynced}
    />
  );
}
