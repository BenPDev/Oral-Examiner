import { useState, useEffect, useRef, useCallback } from 'react';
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

function LeitnerSyncBadge({ synced }: { synced: boolean }) {
  if (!synced) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 14px',
        background: 'rgba(45, 155, 90, 0.12)',
        border: '1px solid rgba(45, 155, 90, 0.3)',
        borderRadius: 8,
        color: '#2D9B5A',
        fontSize: '0.78rem',
        letterSpacing: '0.04em',
        marginTop: 10,
      }}
    >
      <span>✓</span>
      <span>Progresso Leitner atualizado para esta matéria</span>
    </motion.div>
  );
}

function ReportContent({ evaluation, onNew, onHistory, onDashboard, leitnerSynced }: {
  evaluation: Evaluation;
  onNew: () => void;
  onHistory: () => void;
  onDashboard: () => void;
  leitnerSynced: boolean;
}) {
  return (
    <motion.div className="report-page" variants={container} initial="hidden" animate="show">
      <motion.div className="report-intro" variants={fadeUp}>
        <p className="report-subtitle">Análise jurídica completa da sua simulação</p>
        <LeitnerSyncBadge synced={leitnerSynced} />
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

  // ── 1. Try cache / DB ────────────────────────────────────────────────────
  const { data: cachedEval, isLoading: cacheLoading, error: cacheError } = useEvaluation(sessionId);

  // ── 2. Generate with AI only when cache returns null (first time) ────────
  const [generated, setGenerated]   = useState<Evaluation | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError]     = useState<string | null>(null);

  // ── 3. Leitner sync for curated sessions ─────────────────────────────────
  const [leitnerSynced, setLeitnerSynced] = useState(false);
  const leitnerSyncedRef = useRef(false);

  const syncLeitner = useCallback(async (evaluation: Evaluation) => {
    if (!session || !sessionId || leitnerSyncedRef.current) return;

    const raw = sessionStorage.getItem(`tv-bank-map-${sessionId}`);
    if (!raw) return; // not a curated session

    let bankMap: Record<string, string>;
    try { bankMap = JSON.parse(raw); }
    catch { return; }

    if (!Object.keys(bankMap).length) return;

    // Recover the ordered questions to map order_index → bank_question_id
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

    const updates = evaluation.turns_analysis
      .filter(t => turnToBankId[t.turn_number])
      .map(t =>
        fetch(`/api/question-bank/${turnToBankId[t.turn_number]}/progress`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ score: t.score }),
        }).catch(() => { /* silent — Leitner sync failure never blocks the report */ }),
      );

    await Promise.all(updates);
    sessionStorage.removeItem(`tv-bank-map-${sessionId}`);
    setLeitnerSynced(true);
  }, [session, sessionId]);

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
        setGenerated(data);
        invalidateSessions();
        syncLeitner(data);
      })
      .catch(err => { if (!cancelled) setGenError(err.message); })
      .finally(() => { if (!cancelled) setGenerating(false); });

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheLoading, cachedEval, sessionId, session?.access_token]);

  // Sync Leitner also when evaluation comes from cache (re-visit)
  useEffect(() => {
    if (cachedEval) syncLeitner(cachedEval);
  }, [cachedEval, syncLeitner]);

  const evaluation = cachedEval ?? generated;
  const loading    = cacheLoading || generating;
  const error      = (cacheError as Error)?.message || genError;

  if (loading) return <AnalyticalLoadingScreen generating={generating} />;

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
      leitnerSynced={leitnerSynced}
    />
  );
}
