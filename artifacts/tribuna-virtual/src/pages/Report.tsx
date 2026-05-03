import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { useAuth } from '../hooks/useAuth';
import { useEvaluation, useInvalidateSessions, type Evaluation } from '../hooks/useSessions';

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.38, ease: [0.16, 1, 0.3, 1] } },
};

function AnalyticalLoadingScreen({ generating }: { generating: boolean }) {
  const steps = [
    'Analisando fundamentação jurídica...',
    'Verificando citações de legislação...',
    'Detectando omissões críticas...',
    'Comparando com gabaritos oficiais...',
    'Gerando relatório analítico...',
  ];
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!generating) return;
    const id = setInterval(() => setStepIndex(i => (i + 1) % steps.length), 1800);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generating]);

  return (
    <div className="analytical-loading">
      <div className="grain-overlay" />
      <motion.div
        className="analytical-content"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <div className="oracle-icon">⚖</div>
        <h2 className="oracle-title">Oracle Jurídico</h2>
        <p className="oracle-subtitle">
          {generating ? 'Analisando sua performance jurídica' : 'Carregando relatório...'}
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

function ScoreGauge({ score }: { score: number }) {
  const color = score >= 7 ? '#2D9B5A' : score >= 5 ? '#F4A261' : '#E63946';
  return (
    <div className="score-gauge">
      <motion.div
        className="score-circle"
        style={{ borderColor: color }}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.15, type: 'spring', stiffness: 220 }}
      >
        <motion.span
          className="score-value"
          style={{ color }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          {score.toFixed(1)}
        </motion.span>
        <span className="score-max">/10</span>
      </motion.div>
    </div>
  );
}

const insightColors = { strength: '#10B981', weakness: '#F4A261', critical_omission: '#EF4444' };
const insightLabels = { strength: '✓ Acerto', weakness: '⚠ Lacuna', critical_omission: '✕ Omissão Crítica' };

function ReportContent({ evaluation, onNew, onHistory, onDashboard }: {
  evaluation: Evaluation;
  onNew: () => void;
  onHistory: () => void;
  onDashboard: () => void;
}) {
  return (
    <motion.div className="report-page" variants={container} initial="hidden" animate="show">
      <motion.div className="report-intro" variants={fadeUp}>
        <p className="report-subtitle">Análise jurídica completa da sua simulação</p>
      </motion.div>

      <div className="report-content">
        <motion.div className="report-overview" variants={fadeUp}>
          <ScoreGauge score={evaluation.final_score} />
          <div className="overview-feedback">
            <h2 className="overview-title">Avaliação Geral</h2>
            <p className="overview-text">{evaluation.overall_feedback}</p>
          </div>
        </motion.div>

        <motion.div className="insights-section" variants={fadeUp}>
          <h2 className="section-title">Análise de Pontos</h2>
          <motion.div className="insights-list" variants={container}>
            {evaluation.insights.map((insight, i) => (
              <motion.div
                key={i}
                className="insight-item"
                style={{ borderLeftColor: insightColors[insight.type] }}
                variants={fadeUp}
              >
                <span className="insight-badge" style={{ color: insightColors[insight.type] }}>
                  {insightLabels[insight.type]}
                </span>
                <p className="insight-text">{insight.text}</p>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>

        <motion.div className="turns-section" variants={fadeUp}>
          <h2 className="section-title">Análise por Questão</h2>
          <motion.div variants={container}>
            {evaluation.turns_analysis.map((turn, i) => {
              const scoreColor = turn.score >= 7 ? '#10B981' : turn.score >= 5 ? '#F4A261' : '#EF4444';
              return (
                <motion.div key={i} className="turn-card" variants={fadeUp}>
                  <div className="turn-header">
                    <span className="turn-number">Questão {turn.turn_number}</span>
                    <span className="turn-score" style={{ color: scoreColor }}>{turn.score.toFixed(1)}/10</span>
                  </div>
                  <p className="turn-question">{turn.question_text}</p>
                  <p className="turn-feedback">{turn.feedback}</p>
                  <div className="turn-diff">
                    {turn.key_points_hit.length > 0 && (
                      <div className="diff-section diff-hit">
                        <div className="diff-label diff-label--hit">Pontos Acertados</div>
                        {turn.key_points_hit.map((p, j) => <div key={j} className="diff-item diff-item--hit">✓ {p}</div>)}
                      </div>
                    )}
                    {turn.key_points_missed.length > 0 && (
                      <div className="diff-section diff-missed">
                        <div className="diff-label diff-label--missed">Pontos Omitidos</div>
                        {turn.key_points_missed.map((p, j) => <div key={j} className="diff-item diff-item--missed">✕ {p}</div>)}
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </motion.div>

        <motion.div className="report-actions" variants={fadeUp}>
          <button className="btn-primary cursor-pointer" onClick={onNew}>Nova Simulação</button>
          <button className="btn-ghost cursor-pointer" onClick={onHistory}>Ver Histórico</button>
          <button className="btn-ghost cursor-pointer" onClick={onDashboard}>Dashboard</button>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default function Report() {
  const { id: sessionId } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { session } = useAuth();
  const invalidateSessions = useInvalidateSessions();

  // ── 1. Try cache / DB (instant if prefetched or previously viewed) ──
  const { data: cachedEval, isLoading: cacheLoading, error: cacheError } = useEvaluation(sessionId);

  // ── 2. Generate with AI only when cache returns null (first time) ──
  const [generated, setGenerated]     = useState<Evaluation | null>(null);
  const [generating, setGenerating]   = useState(false);
  const [genError, setGenError]       = useState<string | null>(null);

  useEffect(() => {
    // cacheLoading=false and cachedEval=null means 404 — needs generation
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
        setGenerated(data);
        invalidateSessions();
      })
      .catch(err => { if (!cancelled) setGenError(err.message); })
      .finally(() => { if (!cancelled) setGenerating(false); });

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheLoading, cachedEval, sessionId, session?.access_token]);

  const evaluation = cachedEval ?? generated;
  const loading    = cacheLoading || generating;
  const error      = (cacheError as Error)?.message || genError;

  if (loading)  return <AnalyticalLoadingScreen generating={generating} />;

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
      onNew={() => navigate('/session/new')}
      onHistory={() => navigate('/historico')}
      onDashboard={() => navigate('/dashboard')}
    />
  );
}
