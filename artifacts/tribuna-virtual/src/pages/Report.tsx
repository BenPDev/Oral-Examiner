import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { useAuth } from '../hooks/useAuth';

interface Insight {
  type: 'strength' | 'weakness' | 'critical_omission';
  text: string;
}

interface TurnAnalysis {
  turn_number: number;
  question_text: string;
  score: number;
  feedback: string;
  key_points_hit: string[];
  key_points_missed: string[];
}

interface Evaluation {
  final_score: number;
  overall_feedback: string;
  insights: Insight[];
  turns_analysis: TurnAnalysis[];
}

function AnalyticalLoadingScreen() {
  const steps = [
    'Analisando fundamentação jurídica...',
    'Verificando citações de legislação...',
    'Detectando omissões críticas...',
    'Comparando com gabaritos oficiais...',
    'Gerando relatório analítico...',
  ];
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStepIndex(i => (i + 1) % steps.length);
    }, 1800);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        <p className="oracle-subtitle">Analisando sua performance jurídica</p>
        <div className="oracle-steps">
          {steps.map((step, i) => (
            <motion.div
              key={i}
              className={`oracle-step ${i === stepIndex ? 'active' : i < stepIndex ? 'done' : ''}`}
              animate={i === stepIndex ? { opacity: 1, x: 0 } : {}}
            >
              <span className="step-dot">
                {i < stepIndex ? '✓' : i === stepIndex ? '▶' : '○'}
              </span>
              <span className="step-text">{step}</span>
            </motion.div>
          ))}
        </div>
        <div className="oracle-bar-track">
          <motion.div
            className="oracle-bar-fill"
            animate={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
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
        transition={{ delay: 0.3, type: 'spring' }}
      >
        <motion.span
          className="score-value"
          style={{ color }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          {score.toFixed(1)}
        </motion.span>
        <span className="score-max">/10</span>
      </motion.div>
    </div>
  );
}

const insightColors = {
  strength: '#10B981',
  weakness: '#F4A261',
  critical_omission: '#EF4444',
};

const insightLabels = {
  strength: '✓ Acerto',
  weakness: '⚠ Lacuna',
  critical_omission: '✕ Omissão Crítica',
};

export default function Report() {
  const { id: sessionId } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { session } = useAuth();

  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    if (!session || !sessionId) return;
    fetch('/api/evaluate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ session_id: sessionId }),
    })
      .then(r => {
        if (!r.ok) throw new Error(`Erro ${r.status}`);
        return r.json();
      })
      .then(data => {
        if (data.error) throw new Error(data.error);
        setEvaluation(data);
        setLoading(false);
      })
      .catch(err => {
        setFetchError(err.message || 'Erro ao carregar avaliação');
        setLoading(false);
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, session?.access_token]);

  if (loading) return <AnalyticalLoadingScreen />;

  if (fetchError || !evaluation) {
    return (
      <div className="report-page">
        <div className="grain-overlay" />
        <div className="report-error">
          <p>Erro ao carregar avaliação.</p>
          <button className="btn-primary cursor-pointer" onClick={() => navigate('/dashboard')}>
            Voltar ao Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="report-page">
      <div className="grain-overlay" />

      <div className="report-header">
        <div className="report-logo">⚖ TRIBUNA VIRTUAL</div>
        <h1 className="report-title">Relatório de Performance</h1>
        <p className="report-subtitle">Análise jurídica completa da sua simulação</p>
      </div>

      <div className="report-content">
        <motion.div
          className="report-overview"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <ScoreGauge score={evaluation.final_score} />
          <div className="overview-feedback">
            <h2 className="overview-title">Avaliação Geral</h2>
            <p className="overview-text">{evaluation.overall_feedback}</p>
          </div>
        </motion.div>

        <motion.div
          className="insights-section"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h2 className="section-title">Análise de Pontos</h2>
          <div className="insights-list">
            {evaluation.insights.map((insight, i) => (
              <motion.div
                key={i}
                className="insight-item"
                style={{ borderLeftColor: insightColors[insight.type] }}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 * i }}
              >
                <span
                  className="insight-badge"
                  style={{ color: insightColors[insight.type] }}
                >
                  {insightLabels[insight.type]}
                </span>
                <p className="insight-text">{insight.text}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          className="turns-section"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h2 className="section-title">Análise por Questão</h2>
          {evaluation.turns_analysis.map((turn, i) => {
            const scoreColor = turn.score >= 7 ? '#10B981' : turn.score >= 5 ? '#F4A261' : '#EF4444';
            return (
              <motion.div
                key={i}
                className="turn-card"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * i }}
              >
                <div className="turn-header">
                  <span className="turn-number">Questão {turn.turn_number}</span>
                  <span className="turn-score" style={{ color: scoreColor }}>
                    {turn.score.toFixed(1)}/10
                  </span>
                </div>
                <p className="turn-question">{turn.question_text}</p>
                <p className="turn-feedback">{turn.feedback}</p>
                <div className="turn-diff">
                  {turn.key_points_hit.length > 0 && (
                    <div className="diff-section diff-hit">
                      <div className="diff-label diff-label--hit">Pontos Acertados</div>
                      {turn.key_points_hit.map((p, j) => (
                        <div key={j} className="diff-item diff-item--hit">✓ {p}</div>
                      ))}
                    </div>
                  )}
                  {turn.key_points_missed.length > 0 && (
                    <div className="diff-section diff-missed">
                      <div className="diff-label diff-label--missed">Pontos Omitidos</div>
                      {turn.key_points_missed.map((p, j) => (
                        <div key={j} className="diff-item diff-item--missed">✕ {p}</div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        <div className="report-actions">
          <button
            className="btn-primary cursor-pointer"
            onClick={() => navigate('/session/new')}
          >
            Nova Simulação
          </button>
          <button
            className="btn-ghost cursor-pointer"
            onClick={() => navigate('/dashboard')}
          >
            Voltar ao Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
