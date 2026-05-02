import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { useAuth } from '../hooks/useAuth';
import { FileText, Clock, ChevronRight } from 'lucide-react';

interface SessionRecord {
  id: string;
  subject: string;
  difficulty: string;
  questions_count: number;
  status: string;
  created_at: string;
  completed_at: string | null;
  final_score: number | null;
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

export default function Historico() {
  const { session } = useAuth();
  const [, navigate] = useLocation();
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session) return;
    fetch('/api/sessions', {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then(r => r.json())
      .then(data => setSessions(Array.isArray(data) ? data : []))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false));
  }, [session]);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const statusLabel: Record<string, string> = {
    completed: 'Concluída',
    in_progress: 'Em andamento',
    cancelled: 'Cancelada',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="dashboard-welcome">
        <h2 className="dashboard-title">Histórico de Simulações</h2>
        <p className="dashboard-subtitle">Acesse os resultados de todas as suas sessões.</p>
      </div>

      {loading ? (
        <div className="loading-text">Carregando...</div>
      ) : sessions.length === 0 ? (
        <div className="historico-empty">
          <Clock size={40} strokeWidth={1.5} />
          <p>Nenhuma simulação ainda.</p>
          <button className="btn-primary cursor-pointer" style={{ marginTop: 16, maxWidth: 240 }} onClick={() => navigate('/session/new')}>
            Iniciar primeira simulação
          </button>
        </div>
      ) : (
        <div className="sessions-list">
          {sessions.map((s, i) => {
            const isCompleted = s.status === 'completed';
            return (
              <motion.div
                key={s.id}
                className={`session-card ${isCompleted ? 'session-card--clickable' : ''}`}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                onClick={() => isCompleted && navigate(`/session/${s.id}/report`)}
                title={isCompleted ? 'Ver resultado' : undefined}
              >
                <div className="session-card-left">
                  <div className="session-subject">{s.subject}</div>
                  <div className="session-meta">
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
        </div>
      )}
    </motion.div>
  );
}
