import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { useAuth } from '../hooks/useAuth';
import { useSessions, SessionRecord } from '../hooks/useSessions';
import { ChevronRight, FileText } from 'lucide-react';

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show:   { opacity: 1, y:  0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
};

const fadeIn = {
  hidden: { opacity: 0 },
  show:   { opacity: 1, transition: { duration: 0.35 } },
};

function SkeletonCard({ wide }: { wide?: boolean }) {
  return (
    <div className={`skeleton-card ${wide ? 'skeleton-card--wide' : ''}`} aria-hidden="true">
      <div className="skeleton-line skeleton-line--short" />
      <div className="skeleton-line skeleton-line--long" />
    </div>
  );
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
    <motion.div className="chart-section" variants={fadeUp}>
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
    </motion.div>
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
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { data: sessions = [], isLoading, isError } = useSessions();

  const completedSessions  = sessions.filter(s => s.status === 'completed');
  const scoredSessions     = completedSessions.filter(s => s.final_score !== null);
  const avgScore           = scoredSessions.length > 0
    ? (scoredSessions.reduce((sum, s) => sum + (s.final_score ?? 0), 0) / scoredSessions.length).toFixed(1)
    : '—';
  const recentSessions     = sessions.slice(0, 5);
  const displayName        = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Candidato';

  return (
    <motion.div variants={container} initial="hidden" animate="show">

      {/* Welcome */}
      <motion.div className="dashboard-welcome" variants={fadeUp}>
        <h2 className="dashboard-title">Bem-vindo, {displayName}</h2>
        <p className="dashboard-subtitle">Prepare-se para a banca. Cada simulação conta.</p>
      </motion.div>

      {/* Stats */}
      {isLoading ? (
        <motion.div className="stats-grid" variants={fadeIn}>
          <SkeletonCard /><SkeletonCard /><SkeletonCard />
        </motion.div>
      ) : (
        <motion.div className="stats-grid" variants={container}>
          {[
            { value: sessions.length,           label: 'Simulações'    },
            { value: completedSessions.length,   label: 'Concluídas'   },
            { value: avgScore,                   label: 'Média de Notas',
              color: avgScore !== '—'
                ? (parseFloat(avgScore) >= 7 ? '#2D9B5A' : parseFloat(avgScore) >= 5 ? '#F4A261' : '#E63946')
                : undefined },
          ].map(stat => (
            <motion.div key={stat.label} className="stat-card" variants={fadeUp}>
              <div className="stat-value" style={stat.color ? { color: stat.color } : {}}>
                {stat.value}
              </div>
              <div className="stat-label">{stat.label}</div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* CTA */}
      <motion.div className="new-session-section" variants={fadeUp}>
        <motion.button
          className="btn-start-session cursor-pointer"
          onClick={() => navigate('/session/new')}
          whileHover={{ scale: 1.02, boxShadow: '0 0 32px rgba(230,57,70,0.25)' }}
          whileTap={{ scale: 0.97 }}
          transition={{ duration: 0.2 }}
        >
          <span className="btn-start-icon">▶</span>
          Iniciar Nova Simulação
        </motion.button>
      </motion.div>

      {/* Error state */}
      {isError && (
        <motion.div className="form-error" variants={fadeUp}>
          Não foi possível carregar os dados. Tente recarregar a página.
        </motion.div>
      )}

      {/* Evolution chart */}
      {!isLoading && scoredSessions.length >= 2 && <ScoreChart sessions={sessions} />}

      {/* Recent sessions */}
      {isLoading ? (
        <motion.div className="history-section" variants={fadeIn}>
          <div className="section-title-row">
            <div className="skeleton-line skeleton-line--medium" style={{ width: 140 }} />
          </div>
          <div className="sessions-list">
            {[0, 1, 2].map(i => <SkeletonCard key={i} wide />)}
          </div>
        </motion.div>
      ) : recentSessions.length > 0 ? (
        <motion.div className="history-section" variants={fadeUp}>
          <div className="section-title-row">
            <h3 className="section-title">Sessões Recentes</h3>
            <button className="section-link cursor-pointer" onClick={() => navigate('/historico')}>
              Ver tudo <ChevronRight size={13} />
            </button>
          </div>
          <motion.div className="sessions-list" variants={container}>
            {recentSessions.map(s => {
              const isCompleted = s.status === 'completed';
              return (
                <motion.div
                  key={s.id}
                  className={`session-card ${isCompleted ? 'session-card--clickable' : ''}`}
                  variants={fadeUp}
                  whileHover={isCompleted ? { x: 4, transition: { duration: 0.15 } } : {}}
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
          </motion.div>
        </motion.div>
      ) : (
        <motion.div className="historico-empty" variants={fadeUp}>
          <motion.div
            animate={{ opacity: [0.4, 0.7, 0.4] }}
            transition={{ duration: 3, repeat: Infinity }}
          >
            ⚖
          </motion.div>
          <p>Nenhuma simulação ainda.</p>
          <button className="btn-primary cursor-pointer" style={{ marginTop: 16, maxWidth: 240 }} onClick={() => navigate('/session/new')}>
            Iniciar primeira simulação
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}
