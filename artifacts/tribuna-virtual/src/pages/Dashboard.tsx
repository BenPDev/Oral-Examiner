import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { useAuth } from '../hooks/useAuth';
import { ChevronRight, FileText } from 'lucide-react';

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

function ScoreChart({ sessions }: { sessions: SessionRecord[] }) {
  const scored = sessions
    .filter(s => s.status === 'completed' && s.final_score !== null)
    .slice().reverse().slice(-10)
    .map((s, i) => ({
      index: i + 1,
      score: s.final_score as number,
      subject: s.subject.split(' ').slice(0, 2).join(' '),
      date: new Date(s.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
    }));

  if (scored.length < 2) return null;

  const avg = scored.reduce((sum, s) => sum + s.score, 0) / scored.length;
  const last = scored[scored.length - 1].score;
  const trend = scored.length >= 2 ? last - scored[scored.length - 2].score : 0;

  return (
    <div className="chart-section">
      <h3 className="section-title">Evolução de Desempenho</h3>
      <div className="chart-card">
        <div className="score-chart-wrapper">
          <div className="chart-meta">
            <div className="chart-stat">
              <span className="chart-stat-value">{avg.toFixed(1)}</span>
              <span className="chart-stat-label">Média geral</span>
            </div>
            <div className="chart-stat">
              <span className={`chart-stat-value ${trend >= 0 ? 'trend-up' : 'trend-down'}`}>
                {trend >= 0 ? '+' : ''}{trend.toFixed(1)}
              </span>
              <span className="chart-stat-label">vs. anterior</span>
            </div>
            <div className="chart-stat">
              <span className="chart-stat-value">{scored.length}</span>
              <span className="chart-stat-label">avaliadas</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={scored} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
              <XAxis dataKey="date" tick={{ fill: '#5B6068', fontSize: 10, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 10]} ticks={[0, 5, 7, 10]} tick={{ fill: '#5B6068', fontSize: 10, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#111316', border: '1px solid rgba(240,240,240,0.08)', borderRadius: 2, fontSize: 11, fontFamily: 'JetBrains Mono', color: '#F0F0F0' }}
                formatter={(v: number) => [`${v.toFixed(1)} / 10`, 'Nota']}
                labelFormatter={(_: unknown, payload: any[]) => payload?.[0]?.payload?.subject || ''}
              />
              <ReferenceLine y={7} stroke="rgba(45,155,90,0.3)" strokeDasharray="4 4"
                label={{ value: 'Aprovado', position: 'right', fill: '#2D9B5A', fontSize: 9 }} />
              <Line type="monotone" dataKey="score" stroke="#E63946" strokeWidth={2}
                dot={{ fill: '#E63946', r: 3, strokeWidth: 0 }}
                activeDot={{ fill: '#F0F0F0', r: 4, strokeWidth: 0 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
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

export default function Dashboard() {
  const { session } = useAuth();
  const [, navigate] = useLocation();
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!session) return;
    fetch('/api/sessions', { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(r => r.json())
      .then(data => setSessions(Array.isArray(data) ? data : []))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false));
  }, [session]);

  const completedSessions = sessions.filter(s => s.status === 'completed');
  const scoredSessions = completedSessions.filter(s => s.final_score !== null);
  const avgScore = scoredSessions.length > 0
    ? (scoredSessions.reduce((sum, s) => sum + (s.final_score ?? 0), 0) / scoredSessions.length).toFixed(1)
    : '—';

  const recentSessions = sessions.slice(0, 5);

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <div className="dashboard-welcome">
        <h2 className="dashboard-title">Bem-vindo, Candidato</h2>
        <p className="dashboard-subtitle">Prepare-se para a banca. Cada simulação conta.</p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{loading ? '—' : sessions.length}</div>
          <div className="stat-label">Simulações</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{loading ? '—' : completedSessions.length}</div>
          <div className="stat-label">Concluídas</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{
            color: avgScore !== '—'
              ? (parseFloat(avgScore) >= 7 ? '#2D9B5A' : parseFloat(avgScore) >= 5 ? '#F4A261' : '#E63946')
              : undefined,
          }}>
            {loading ? '—' : avgScore}
          </div>
          <div className="stat-label">Média de Notas</div>
        </div>
      </div>

      {/* CTA */}
      <div className="new-session-section">
        <motion.button
          className="btn-start-session cursor-pointer"
          onClick={() => navigate('/session/new')}
          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
        >
          <span className="btn-start-icon">▶</span>
          Iniciar Nova Simulação
        </motion.button>
      </div>

      {/* Evolution chart */}
      {!loading && scoredSessions.length >= 2 && <ScoreChart sessions={sessions} />}

      {/* Recent sessions */}
      {!loading && recentSessions.length > 0 && (
        <div className="history-section">
          <div className="section-title-row">
            <h3 className="section-title">Sessões Recentes</h3>
            <button className="section-link cursor-pointer" onClick={() => navigate('/historico')}>
              Ver tudo <ChevronRight size={13} />
            </button>
          </div>
          <div className="sessions-list">
            {recentSessions.map((s, i) => {
              const isCompleted = s.status === 'completed';
              return (
                <motion.div
                  key={s.id}
                  className={`session-card ${isCompleted ? 'session-card--clickable' : ''}`}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  onClick={() => isCompleted && navigate(`/session/${s.id}/report`)}
                >
                  <div className="session-card-left">
                    <div className="session-subject">{s.subject}</div>
                    <div className="session-meta">
                      {s.difficulty} · {s.questions_count} questões ·{' '}
                      {new Date(s.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                  <div className="session-card-right">
                    <ScoreBadge score={s.final_score} />
                    <div className={`session-status session-status--${s.status}`}>
                      {s.status === 'completed' ? 'Concluída' : s.status === 'in_progress' ? 'Em andamento' : 'Cancelada'}
                    </div>
                    {isCompleted && (
                      <span className="session-card-action">
                        <FileText size={13} /><ChevronRight size={13} />
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
}
