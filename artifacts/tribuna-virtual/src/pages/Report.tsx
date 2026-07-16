import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap, ListTodo, BookOpen, Target, CalendarDays,
  CheckCircle2, AlertCircle, XCircle,
  ChevronDown, ChevronRight, History, LayoutDashboard, Plus,
} from 'lucide-react';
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

// ── Helpers ───────────────────────────────────────────────────────────────────

function scoreColor(s: number) {
  return s >= 8 ? '#10B981' : s >= 5 ? '#F4A261' : '#EF4444';
}

function tierLabel(s: number) {
  return s >= 8 ? 'APTO' : s >= 5 ? 'EM DESENVOLVIMENTO' : 'CRÍTICO';
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function estimateDuration(meta: SessionMeta): string | null {
  if (!meta.completed_at || !meta.created_at) return null;
  const mins = Math.round(
    (new Date(meta.completed_at).getTime() - new Date(meta.created_at).getTime()) / 60000,
  );
  return mins >= 1 ? `~${mins} min` : null;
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
        padding: '2px 10px',
        background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)',
        color: '#10B981', fontSize: '0.65rem', letterSpacing: '0.06em', fontWeight: 600,
        fontFamily: 'var(--font-mono)',
      }}
    >
      ✓ LEITNER ATUALIZADO
    </motion.span>
  );
}

// ── Tab type ──────────────────────────────────────────────────────────────────

type Tab = 'veredicto' | 'questoes' | 'agenda';

// ── Veredicto tab ─────────────────────────────────────────────────────────────

function TabVeredicto({ evaluation }: { evaluation: Evaluation }) {
  const color = scoreColor(evaluation.final_score);

  return (
    <motion.div
      key="veredicto"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
    >
      {/* Top 2-col grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 40 }}>

        {/* Left — Score + feedback */}
        <div className="cockpit-panel" style={{
          background: 'var(--surface-low)', border: '1px solid var(--border)',
          padding: '28px 28px', position: 'relative', overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute', top: 0, right: 0,
            width: 120, height: 120,
            background: 'rgba(230,57,70,0.05)', borderRadius: '50%', filter: 'blur(40px)',
          }} />

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 24 }}>
            {/* Score circle */}
            <div style={{ position: 'relative', flexShrink: 0, width: 108, height: 108 }}>
              <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                <circle cx="54" cy="54" r="50" fill="none" stroke="var(--surface-mid)" strokeWidth="4" />
                <circle
                  cx="54" cy="54" r="50" fill="none"
                  stroke={color} strokeWidth="4"
                  strokeDasharray={`${(evaluation.final_score / 10) * 314} 314`}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dasharray 1s ease-out' }}
                />
              </svg>
              <div style={{
                position: 'absolute', inset: 0,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              }}>
                <span style={{ fontFamily: 'var(--font-title)', fontSize: '2rem', fontWeight: 800, color, lineHeight: 1 }}>
                  {evaluation.final_score.toFixed(1)}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text-dim)', marginTop: 2 }}>
                  SCORE
                </span>
              </div>
            </div>

            <div style={{ flex: 1 }}>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-dim)', marginBottom: 4 }}>
                  Status do Sistema
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6,
                  fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700,
                  letterSpacing: '0.08em', color }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: color, flexShrink: 0 }} />
                  {tierLabel(evaluation.final_score)}
                </div>
              </div>
              <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '0.9rem', fontWeight: 700, marginBottom: 8, color: 'var(--text-high)' }}>
                Parecer Global
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.65, margin: 0 }}>
                {evaluation.overall_feedback}
              </p>
            </div>
          </div>
        </div>

        {/* Right — Competency map */}
        <div className="cockpit-panel" style={{
          background: 'var(--surface-low)', border: '1px solid var(--border)', padding: '28px 28px',
        }}>
          <h3 style={{
            fontFamily: 'var(--font-title)', fontSize: '0.9rem', fontWeight: 700, marginBottom: 20,
            display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-high)',
          }}>
            <span style={{ width: 6, height: 6, background: 'var(--primary-red)', flexShrink: 0 }} />
            Mapa de Competências
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {evaluation.turns_analysis.map((turn, i) => {
              const c = scoreColor(turn.score);
              return (
                <div key={i}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-high)', maxWidth: '72%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {turn.topic || `Questão ${turn.turn_number}`}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: c, fontWeight: 700 }}>
                      {turn.score.toFixed(1)}/10
                    </span>
                  </div>
                  <div style={{ height: 4, background: 'var(--surface-mid)', overflow: 'hidden' }}>
                    <motion.div
                      style={{ height: '100%', background: c }}
                      initial={{ width: 0 }}
                      animate={{ width: `${(turn.score / 10) * 100}%` }}
                      transition={{ duration: 0.9, ease: 'easeOut', delay: 0.15 + i * 0.08 }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{
            marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.63rem', color: 'var(--text-dim)', letterSpacing: '0.08em' }}>
              MÉDIA GERAL
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.83rem', fontWeight: 700, color: scoreColor(evaluation.final_score) }}>
              {evaluation.final_score.toFixed(1)} / 10
            </span>
          </div>
        </div>
      </div>

      {/* Insights grid */}
      {evaluation.insights.length > 0 && (
        <div>
          <h3 style={{
            fontFamily: 'var(--font-title)', fontSize: '1rem', fontWeight: 700, marginBottom: 16,
            display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-high)',
          }}>
            <span style={{ width: 6, height: 6, background: 'var(--primary-red)', flexShrink: 0 }} />
            Diagnóstico Tático
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {evaluation.insights.map((insight, i) => {
              const cfg = {
                strength:         { color: '#10B981', Icon: CheckCircle2, label: 'Acerto' },
                weakness:         { color: '#F4A261', Icon: AlertCircle,  label: 'Lacuna' },
                critical_omission:{ color: '#EF4444', Icon: XCircle,      label: 'Omissão Crítica' },
              }[insight.type] ?? { color: 'var(--text-dim)', Icon: AlertCircle, label: insight.type };

              return (
                <div key={i} className="cockpit-card-clip" style={{
                  background: 'var(--surface-low)',
                  borderTop: '1px solid var(--border)', borderRight: '1px solid var(--border)',
                  borderBottom: '1px solid var(--border)',
                  borderLeft: `2px solid ${cfg.color}`,
                  padding: '14px 16px',
                  display: 'flex', gap: 12,
                }}>
                  <div style={{ marginTop: 2, flexShrink: 0, color: cfg.color }}>
                    <cfg.Icon size={14} />
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-dim)', marginBottom: 6 }}>
                      {cfg.label}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                      {insight.text}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
}

// ── Por Questão tab ───────────────────────────────────────────────────────────

function QuestionAccordion({ turn, isOpen, onToggle }: {
  turn: TurnAnalysis; isOpen: boolean; onToggle: () => void;
}) {
  const color = scoreColor(turn.score);
  return (
    <div className="cockpit-card-clip" style={{
      background: 'var(--surface-low)', border: '1px solid var(--border)',
    }}>
      <button
        onClick={onToggle}
        style={{
          width: '100%', display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', padding: '16px 18px',
          background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 0 }}>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700,
            background: 'var(--surface-mid)', color: 'var(--primary-red)',
            padding: '3px 8px', flexShrink: 0,
          }}>
            Q{String(turn.turn_number).padStart(2, '0')}
          </span>
          <span style={{
            fontFamily: 'var(--font-title)', fontWeight: 700, fontSize: '0.9rem',
            color: 'var(--text-high)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {turn.topic || `Questão ${turn.turn_number}`}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0, marginLeft: 12 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.83rem', fontWeight: 700, color }}>
            {turn.score.toFixed(1)}/10
          </span>
          <span style={{ color: 'var(--text-dim)' }}>
            {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </span>
        </div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{ padding: '0 18px 20px', borderTop: '1px solid var(--border)' }}>

              {/* Question text */}
              {turn.question_text && (
                <p style={{
                  margin: '16px 0 14px', fontSize: '0.83rem',
                  color: 'var(--text-muted)', lineHeight: 1.7, fontStyle: 'italic',
                }}>
                  "{turn.question_text}"
                </p>
              )}

              {/* Argumentation */}
              {turn.argumentation_structure && (
                <div style={{
                  marginBottom: 16, padding: '10px 14px',
                  background: 'var(--surface-mid)', borderLeft: '2px solid var(--border-mid)',
                }}>
                  <span style={{
                    display: 'block', marginBottom: 6,
                    fontFamily: 'var(--font-mono)', fontSize: '0.6rem',
                    textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--text-dim)',
                  }}>
                    Estrutura Argumentativa
                  </span>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.65 }}>
                    {turn.argumentation_structure}
                  </p>
                </div>
              )}

              {/* Key points grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 16 }}>
                {turn.key_points_hit.length > 0 && (
                  <div>
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12,
                      fontFamily: 'var(--font-mono)', fontSize: '0.6rem',
                      textTransform: 'uppercase', letterSpacing: '0.1em', color: '#10B981',
                    }}>
                      <CheckCircle2 size={12} /> Pontos Atingidos
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {turn.key_points_hit.map((pt, i) => (
                        <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          <span style={{ color: '#10B981', fontSize: '0.55rem', marginTop: 4, flexShrink: 0 }}>■</span>
                          {pt}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {turn.key_points_missed.length > 0 && (
                  <div>
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12,
                      fontFamily: 'var(--font-mono)', fontSize: '0.6rem',
                      textTransform: 'uppercase', letterSpacing: '0.1em', color: '#EF4444',
                    }}>
                      <XCircle size={12} /> Pontos Omitidos
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {turn.key_points_missed.map((pt, i) => (
                        <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          <span style={{ color: '#EF4444', fontSize: '0.55rem', marginTop: 4, flexShrink: 0 }}>■</span>
                          {pt}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Doctrine references */}
              {turn.doctrine_references && turn.doctrine_references.length > 0 && (
                <div style={{ paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                  <span style={{
                    display: 'block', marginBottom: 10,
                    fontFamily: 'var(--font-mono)', fontSize: '0.6rem',
                    textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-dim)',
                  }}>
                    Referências Doutrinárias & Jurisprudenciais
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {turn.doctrine_references.map((ref, i) => (
                      <span key={i} style={{
                        fontFamily: 'var(--font-mono)', fontSize: '0.7rem', padding: '3px 8px',
                        background: 'var(--surface-mid)', border: '1px solid var(--border)',
                        color: 'var(--text-high)',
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
    </div>
  );
}

function TabQuestoes({ evaluation }: { evaluation: Evaluation }) {
  const [openTurn, setOpenTurn] = useState<number | null>(
    evaluation.turns_analysis[0]?.turn_number ?? null,
  );

  return (
    <motion.div
      key="questoes"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      style={{ maxWidth: 800, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 10 }}
    >
      {evaluation.turns_analysis.map(turn => (
        <QuestionAccordion
          key={turn.turn_number}
          turn={turn}
          isOpen={openTurn === turn.turn_number}
          onToggle={() => setOpenTurn(p => p === turn.turn_number ? null : turn.turn_number)}
        />
      ))}
    </motion.div>
  );
}

// ── Agenda tab ────────────────────────────────────────────────────────────────

function TabAgenda({ evaluation }: { evaluation: Evaluation }) {
  const ordered = [...(evaluation.study_agenda ?? [])].sort((a, b) => {
    return { alta: 0, media: 1, baixa: 2 }[a.priority] - { alta: 0, media: 1, baixa: 2 }[b.priority];
  });

  const agendaConfig = {
    alta:  { color: '#EF4444', letter: 'A', label: 'Alta Prioridade' },
    media: { color: '#F4A261', letter: 'M', label: 'Média Prioridade' },
    baixa: { color: '#10B981', letter: 'B', label: 'Baixa Prioridade' },
  };

  return (
    <motion.div
      key="agenda"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      style={{ maxWidth: 800, margin: '0 auto' }}
    >
      <h3 style={{
        fontFamily: 'var(--font-title)', fontSize: '1rem', fontWeight: 700, marginBottom: 20,
        display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-high)',
      }}>
        <span style={{ width: 6, height: 6, background: 'var(--primary-red)', flexShrink: 0 }} />
        Plano de Ação
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {ordered.map((item, idx) => {
          const cfg = agendaConfig[item.priority];
          return (
            <div key={idx} className="cockpit-card-clip" style={{
              background: 'var(--surface-low)', border: '1px solid var(--border)',
              padding: '20px 22px',
              display: 'flex', gap: 20,
            }}>
              <div style={{ flexShrink: 0, width: 52 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: 4 }}>
                  Prior.
                </div>
                <div style={{ fontFamily: 'var(--font-title)', fontSize: '2.8rem', fontWeight: 800, lineHeight: 1, color: cfg.color }}>
                  {cfg.letter}
                </div>
              </div>

              <div style={{ flex: 1 }}>
                <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-high)', marginBottom: 6 }}>
                  {item.topico}
                </h4>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.65, marginBottom: 12 }}>
                  {item.descricao}
                </p>
                {item.referencias && item.referencias.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {item.referencias.map((ref, rIdx) => (
                      <span key={rIdx} style={{
                        fontFamily: 'var(--font-mono)', fontSize: '0.65rem', padding: '3px 8px',
                        background: `${cfg.color}12`, border: `1px solid ${cfg.color}28`,
                        color: cfg.color, textTransform: 'uppercase', letterSpacing: '0.04em',
                      }}>
                        {ref}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{
        marginTop: 16, padding: '12px 16px',
        background: 'rgba(230,57,70,0.04)', border: '1px solid rgba(230,57,70,0.12)',
      }}>
        <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-dim)', lineHeight: 1.6 }}>
          <strong style={{ color: 'var(--text-muted)' }}>Como usar esta agenda:</strong>
          {' '}Estude os itens de alta prioridade antes da próxima simulação. Use o Banco Curado para praticar as matérias com maior déficit.
        </p>
      </div>
    </motion.div>
  );
}

// ── Report content (cockpit) ──────────────────────────────────────────────────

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
  const [activeTab, setActiveTab] = useState<Tab>('veredicto');
  const isCurated = !!meta?.discipline;
  const duration  = meta ? estimateDuration(meta) : null;

  const TABS: { id: Tab; label: string; Icon: React.ElementType }[] = [
    { id: 'veredicto', label: 'Veredicto',   Icon: Zap },
    { id: 'questoes',  label: 'Por Questão', Icon: ListTodo },
    { id: 'agenda',    label: 'Agenda',      Icon: BookOpen },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>

      {/* ── Cockpit Header ──────────────────────────────────────────────────── */}
      <header style={{
        position: 'sticky', top: 60, zIndex: 40,
        background: 'var(--surface-low)', borderBottom: '1px solid var(--border)',
      }}>
        {/* Top info bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10B981', animation: 'pulse 2s infinite', flexShrink: 0 }} />
              <h1 style={{
                fontFamily: 'var(--font-title)', fontWeight: 700, fontSize: '1rem',
                textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-high)',
              }}>
                Simulação Encerrada
              </h1>
              <LeitnerSyncBadge synced={leitnerSynced} />
            </div>

            {meta && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 14,
                fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-dim)',
              }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Target size={11} />
                  {meta.subject}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ListTodo size={11} />
                  {meta.questions_count} Qs
                </span>
                {meta.completed_at && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <CalendarDays size={11} />
                    {formatDate(meta.completed_at)}
                    {duration && ` · ${duration}`}
                  </span>
                )}
                <span style={{
                  fontSize: '0.6rem', fontWeight: 600, letterSpacing: '0.06em',
                  padding: '1px 6px',
                  background: isCurated ? 'rgba(16,185,129,0.1)' : 'rgba(107,127,240,0.1)',
                  border: isCurated ? '1px solid rgba(16,185,129,0.25)' : '1px solid rgba(107,127,240,0.25)',
                  color: isCurated ? '#10B981' : '#6B7FF0',
                }}>
                  {isCurated ? 'BANCO CURADO' : 'GERADA POR IA'}
                </span>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={onHistory}
              className="cockpit-btn-ghost"
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <History size={12} />
              <span>Histórico</span>
            </button>
            <button
              onClick={onDashboard}
              className="cockpit-btn-ghost"
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <LayoutDashboard size={12} />
              <span>Dashboard</span>
            </button>
            <button
              onClick={onNew}
              className="cockpit-btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={12} />
              <span>Nova</span>
            </button>
          </div>
        </div>

        {/* Tab nav */}
        <div style={{ display: 'flex', gap: 0, padding: '0 24px' }}>
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={activeTab === id ? 'cockpit-tab cockpit-tab-active' : 'cockpit-tab cockpit-tab-inactive'}
              style={{ display: 'flex', alignItems: 'center', gap: 7 }}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* ── Tab content ─────────────────────────────────────────────────────── */}
      <main style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px 60px', width: '100%' }}>
        <AnimatePresence mode="wait">
          {activeTab === 'veredicto' && <TabVeredicto key="v" evaluation={evaluation} />}
          {activeTab === 'questoes'  && <TabQuestoes  key="q" evaluation={evaluation} />}
          {activeTab === 'agenda'    && <TabAgenda    key="a" evaluation={evaluation} />}
        </AnimatePresence>
      </main>
    </div>
  );
}

// ── Page component ────────────────────────────────────────────────────────────

export default function Report() {
  const { id: sessionId } = useParams<{ id: string }>();
  const [, navigate]       = useLocation();
  const { session }        = useAuth();
  const queryClient        = useQueryClient();
  const invalidateSessions = useInvalidateSessions();

  const { data: cachedEval, isLoading: cacheLoading, error: cacheError } = useEvaluation(sessionId);
  const { data: meta } = useSessionMeta(sessionId);

  const [generated, setGenerated]   = useState<Evaluation | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError]     = useState<string | null>(null);
  const [leitnerSynced, setLeitnerSynced] = useState(false);
  const leitnerSyncedRef  = useRef(false);
  // sessionStorage lock prevents re-generation across remounts and HMR
  const LOCK_KEY = `tv-evaluating-${sessionId}`;

  const syncLeitner = useCallback(async (evaluation: Evaluation) => {
    if (!session || !sessionId || leitnerSyncedRef.current) return;
    const raw = sessionStorage.getItem(`tv-bank-map-${sessionId}`);
    if (!raw) return;
    let bankMap: Record<string, string>;
    try { bankMap = JSON.parse(raw); } catch { return; }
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
          }).catch(() => {}),
        ),
    );
    sessionStorage.removeItem(`tv-bank-map-${sessionId}`);
    setLeitnerSynced(true);
  }, [session, sessionId]);

  useEffect(() => {
    // Only generate if: DB fetch done, no eval in DB or cache, session ready
    if (cacheLoading || cachedEval !== null || !session || !sessionId) return;
    // sessionStorage lock: survives remounts (Strict Mode, HMR, fast navigation)
    if (sessionStorage.getItem(LOCK_KEY) === 'true') return;

    sessionStorage.setItem(LOCK_KEY, 'true');
    setGenerating(true);

    fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ session_id: sessionId }),
    })
      .then(r => { if (!r.ok) throw new Error(`Erro ${r.status}`); return r.json(); })
      .then(data => {
        if (data.error) throw new Error(data.error);
        const withAgenda: Evaluation = { ...data, study_agenda: data.study_agenda ?? [] };
        // Populate React Query cache so future in-session navigations are instant
        queryClient.setQueryData(['evaluation', sessionId], withAgenda);
        setGenerated(withAgenda);
        invalidateSessions();
        syncLeitner(withAgenda);
      })
      .catch(err => { setGenError(err.message); })
      .finally(() => {
        sessionStorage.removeItem(LOCK_KEY);
        setGenerating(false);
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheLoading, cachedEval, sessionId, session?.access_token, LOCK_KEY]);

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
