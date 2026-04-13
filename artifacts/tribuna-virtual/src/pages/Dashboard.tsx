import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';

interface SessionRecord {
  id: string;
  subject: string;
  difficulty: string;
  questions_count: number;
  status: string;
  created_at: string;
  completed_at: string | null;
}

export default function Dashboard() {
  const { user, session, signOut } = useAuth();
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

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });

  const difficultyLabel = (d: string) =>
    d === 'Padrao' ? 'Padrão' : d === 'Banca Real' ? 'Banca Real' : d;

  const completedCount = sessions.filter(s => s.status === 'completed').length;
  const avgScore = sessions.length > 0 ? Math.round((completedCount / sessions.length) * 100) : 0;

  return (
    <div className="dashboard-page">
      <div className="grain-overlay" />

      <header className="dashboard-header">
        <div className="dashboard-logo">
          <span className="logo-mark">⚖</span>
          <span className="logo-text">TRIBUNA VIRTUAL</span>
        </div>
        <div className="dashboard-user">
          <span className="user-email">{user?.email}</span>
          <button className="btn-ghost cursor-pointer" onClick={handleSignOut}>Sair</button>
        </div>
      </header>

      <main className="dashboard-main">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="dashboard-welcome">
            <h1 className="dashboard-title">Bem-vindo, Candidato</h1>
            <p className="dashboard-subtitle">Prepare-se para a banca. Cada simulação conta.</p>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{sessions.length}</div>
              <div className="stat-label">Simulações Realizadas</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{completedCount}</div>
              <div className="stat-label">Concluídas</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{avgScore}%</div>
              <div className="stat-label">Taxa de Conclusão</div>
            </div>
          </div>

          <div className="new-session-section">
            <motion.button
              className="btn-start-session cursor-pointer"
              onClick={() => navigate('/session/new')}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <span className="btn-start-icon">▶</span>
              Iniciar Nova Simulação
            </motion.button>
          </div>

          {sessions.length > 0 && (
            <div className="history-section">
              <h2 className="section-title">Histórico de Simulações</h2>
              {loading ? (
                <div className="loading-text">Carregando...</div>
              ) : (
                <div className="sessions-list">
                  {sessions.map((s, i) => (
                    <motion.div
                      key={s.id}
                      className="session-card"
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.06 }}
                    >
                      <div className="session-card-left">
                        <div className="session-subject">{s.subject}</div>
                        <div className="session-meta">
                          {difficultyLabel(s.difficulty)} · {s.questions_count} questões · {formatDate(s.created_at)}
                        </div>
                      </div>
                      <div className={`session-status session-status--${s.status}`}>
                        {s.status === 'completed' ? 'Concluída' : s.status === 'in_progress' ? 'Em andamento' : 'Cancelada'}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
