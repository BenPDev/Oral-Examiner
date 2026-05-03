import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { useSessions, usePrefetchEvaluation } from '../hooks/useSessions';
import { FileText, ChevronRight } from 'lucide-react';

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show:   { opacity: 1, y:  0, transition: { duration: 0.38, ease: [0.16, 1, 0.3, 1] } },
};

function SkeletonRow() {
  return (
    <div className="skeleton-card skeleton-card--wide" aria-hidden="true">
      <div className="skeleton-line skeleton-line--medium" />
      <div className="skeleton-line skeleton-line--short" style={{ marginTop: 8 }} />
    </div>
  );
}

function ScoreBadge({ score }: { score: number | null | undefined }) {
  if (score == null) return null;
  const color = score >= 7 ? '#2D9B5A' : score >= 5 ? '#F4A261' : '#E63946';
  return (
    <span className="session-score" style={{ color, borderColor: `${color}33` }}>
      {score.toFixed(1)}
    </span>
  );
}

const statusLabel: Record<string, string> = {
  completed:   'Concluída',
  in_progress: 'Em andamento',
  cancelled:   'Cancelada',
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function Historico() {
  const [, navigate] = useLocation();
  const { data: sessions = [], isLoading, isError, refetch } = useSessions();
  const prefetchEvaluation = usePrefetchEvaluation();

  return (
    <motion.div variants={container} initial="hidden" animate="show">

      <motion.div className="dashboard-welcome" variants={fadeUp}>
        <h2 className="dashboard-title">Histórico de Simulações</h2>
        <p className="dashboard-subtitle">Acesse os resultados de todas as suas sessões.</p>
      </motion.div>

      {isLoading ? (
        <motion.div className="sessions-list" variants={container}>
          {[0, 1, 2, 3].map(i => <SkeletonRow key={i} />)}
        </motion.div>
      ) : isError ? (
        <motion.div className="historico-empty" variants={fadeUp}>
          <p style={{ color: 'var(--text-muted)' }}>Erro ao carregar sessões.</p>
          <button className="btn-primary cursor-pointer" style={{ marginTop: 16, maxWidth: 200 }} onClick={() => refetch()}>
            Tentar novamente
          </button>
        </motion.div>
      ) : sessions.length === 0 ? (
        <motion.div className="historico-empty" variants={fadeUp}>
          <motion.span
            style={{ fontSize: 40, display: 'block' }}
            animate={{ opacity: [0.4, 0.8, 0.4] }}
            transition={{ duration: 3, repeat: Infinity }}
          >
            ⚖
          </motion.span>
          <p>Nenhuma simulação ainda.</p>
          <button className="btn-primary cursor-pointer" style={{ marginTop: 16, maxWidth: 240 }} onClick={() => navigate('/session/new')}>
            Iniciar primeira simulação
          </button>
        </motion.div>
      ) : (
        <motion.div className="sessions-list" variants={container}>
          {sessions.map(s => {
            const isCompleted = s.status === 'completed';
            return (
              <motion.div
                key={s.id}
                className={`session-card ${isCompleted ? 'session-card--clickable' : ''}`}
                variants={fadeUp}
                whileHover={isCompleted ? { x: 4, transition: { duration: 0.15 } } : {}}
                onHoverStart={() => isCompleted && prefetchEvaluation(s.id)}
                onClick={() => isCompleted && navigate(`/session/${s.id}/report`)}
              >
                <div className="session-card-left">
                  <div className="session-subject">{s.subject}</div>
                  <div className="session-meta">
                    <span style={{
                      fontSize: '0.68rem',
                      fontWeight: 600,
                      letterSpacing: '0.06em',
                      color: s.discipline ? '#2D9B5A' : '#6B7FF0',
                      background: s.discipline ? 'rgba(45,155,90,0.1)' : 'rgba(107,127,240,0.1)',
                      border: `1px solid ${s.discipline ? 'rgba(45,155,90,0.25)' : 'rgba(107,127,240,0.25)'}`,
                      borderRadius: 3,
                      padding: '1px 5px',
                      marginRight: 6,
                    }}>
                      {s.discipline ? 'BANCO' : 'IA'}
                    </span>
                    {s.difficulty} · {s.questions_count} questões · {formatDate(s.created_at)}
                  </div>
                </div>
                <div className="session-card-right">
                  <ScoreBadge score={s.final_score} />
                  <div className={`session-status session-status--${s.status}`}>
                    {statusLabel[s.status] ?? s.status}
                  </div>
                  {isCompleted && (
                    <span className="session-card-action">
                      <FileText size={14} />
                      <ChevronRight size={14} />
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </motion.div>
  );
}
