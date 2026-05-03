import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts';
import {
  Play, Activity, Target, Shield, BookOpen,
  CheckCircle, CircleDashed, ChevronRight,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useSessions, type SessionRecord } from '../hooks/useSessions';

// ── Animation variants ─────────────────────────────────────────────────────────

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] } },
};

// ── Helpers ────────────────────────────────────────────────────────────────────

const ACCENT_BLUE = '#6B7FF0';

function scoreColor(score: number | null): string {
  if (score === null) return 'var(--text-muted)';
  if (score >= 8.0) return 'var(--success)';
  if (score >= 7.0) return 'var(--warning)';
  return 'var(--primary-red)';
}

// ── Sub-components ─────────────────────────────────────────────────────────────

interface KpiProps {
  label: string;
  value: string;
  trendLabel: string;
  trendDir: 'up' | 'down' | 'neutral';
  icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }>;
  loading: boolean;
}

function KpiTile({ label, value, trendLabel, trendDir, icon: Icon, loading }: KpiProps) {
  const trendClr =
    trendDir === 'up' ? 'var(--success)' :
    trendDir === 'down' ? 'var(--primary-red)' :
    'var(--text-muted)';
  const arrow = trendDir === 'up' ? '↑' : trendDir === 'down' ? '↓' : '—';

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      padding: '20px 20px',
      borderLeft: '1px solid var(--surface-high)',
      background: 'var(--surface-low)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
        <Icon size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
        <span style={{
          fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.1em',
          color: 'var(--text-muted)', fontFamily: 'var(--font-body)', fontWeight: 500,
        }}>
          {label}
        </span>
      </div>
      {loading ? (
        <div style={{ height: 34, width: 72, background: 'var(--surface-mid)', borderRadius: 2 }} />
      ) : (
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{
            fontSize: '1.85rem', fontWeight: 300,
            color: 'var(--text-high)', fontFamily: 'var(--font-mono)', lineHeight: 1,
          }}>
            {value}
          </span>
          <span style={{ fontSize: '0.68rem', color: trendClr, fontFamily: 'var(--font-body)', lineHeight: 1 }}>
            {arrow} {trendLabel}
          </span>
        </div>
      )}
    </div>
  );
}

function DisciplinaBar({ name, score }: { name: string; score: number }) {
  const clr = scoreColor(score);
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-high)', fontFamily: 'var(--font-body)' }}>{name}</span>
        <span style={{ fontSize: '0.78rem', fontWeight: 500, color: clr, fontFamily: 'var(--font-mono)' }}>
          {score.toFixed(1)}
        </span>
      </div>
      <div style={{ height: 3, background: 'var(--surface-mid)', overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${(score / 10) * 100}%`,
          backgroundColor: clr,
          transition: 'width 1s var(--ease-out)',
        }} />
      </div>
    </div>
  );
}

function SessionRow({
  session,
  onClick,
}: { session: SessionRecord; onClick?: () => void }) {
  const isCompleted = session.status === 'completed';
  const clr = scoreColor(session.final_score);

  return (
    <div
      role={isCompleted ? 'button' : undefined}
      tabIndex={isCompleted ? 0 : undefined}
      onClick={onClick}
      onKeyDown={e => e.key === 'Enter' && onClick?.()}
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '11px 12px',
        borderBottom: '1px solid var(--surface-high)',
        cursor: isCompleted ? 'pointer' : 'default',
        transition: 'background 0.12s',
        borderRadius: 2,
      }}
      onMouseEnter={e => isCompleted && ((e.currentTarget as HTMLElement).style.background = 'var(--surface-mid)')}
      onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = 'transparent')}
    >
      <div style={{ flexShrink: 0 }}>
        {isCompleted
          ? <CheckCircle size={15} style={{ color: 'var(--text-dim)' }} />
          : <CircleDashed size={15} style={{ color: ACCENT_BLUE }} />
        }
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 2 }}>
          <span style={{
            fontSize: '0.84rem', fontWeight: 500, color: 'var(--text-high)',
            fontFamily: 'var(--font-body)',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {session.subject}
          </span>
          {session.status === 'in_progress' && (
            <span style={{
              fontSize: '0.58rem', padding: '1px 5px', flexShrink: 0,
              textTransform: 'uppercase', letterSpacing: '0.07em',
              background: 'rgba(107,127,240,0.12)', color: ACCENT_BLUE, borderRadius: 2,
            }}>
              Em andamento
            </span>
          )}
        </div>
        <div style={{
          display: 'flex', gap: 6, fontSize: '0.68rem',
          color: 'var(--text-dim)', fontFamily: 'var(--font-mono)',
        }}>
          {session.discipline && <span>{session.discipline}</span>}
          {session.discipline && <span>·</span>}
          <span>{session.difficulty}</span>
          <span>·</span>
          <span>{session.questions_count} qts</span>
        </div>
      </div>

      <div style={{ flexShrink: 0, textAlign: 'right' }}>
        {isCompleted && session.final_score !== null ? (
          <>
            <div style={{ fontSize: '0.88rem', fontWeight: 500, color: clr, fontFamily: 'var(--font-mono)' }}>
              {session.final_score.toFixed(1)}
            </div>
            <div style={{ fontSize: '0.6rem', color: 'var(--text-dim)', marginTop: 1 }}>
              {new Date(session.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
            </div>
          </>
        ) : isCompleted ? (
          <span style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>—</span>
        ) : (
          <span style={{
            display: 'flex', alignItems: 'center', gap: 2,
            fontSize: '0.7rem', color: ACCENT_BLUE, fontFamily: 'var(--font-body)',
          }}>
            Retomar <ChevronRight size={11} />
          </span>
        )}
      </div>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { data: sessions = [], isLoading, isError } = useSessions();

  /* ── Derived stats ── */
  const completedSessions = sessions.filter(s => s.status === 'completed');
  const scoredSessions    = completedSessions.filter(s => s.final_score !== null);

  const avgScore = scoredSessions.length > 0
    ? scoredSessions.reduce((sum, s) => sum + (s.final_score ?? 0), 0) / scoredSessions.length
    : null;

  const completionRate = sessions.length > 0
    ? Math.round((completedSessions.length / sessions.length) * 100)
    : 0;

  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const weekCount = sessions.filter(s => new Date(s.created_at).getTime() >= weekAgo).length;

  const scoreTrend = scoredSessions.length >= 2
    ? (scoredSessions[0].final_score ?? 0) - (scoredSessions[1].final_score ?? 0)
    : 0;

  /* ── Discipline breakdown ── */
  const discMap = new Map<string, { sum: number; count: number }>();
  scoredSessions.forEach(s => {
    const key = s.discipline || s.subject;
    const cur = discMap.get(key) ?? { sum: 0, count: 0 };
    discMap.set(key, { sum: cur.sum + (s.final_score ?? 0), count: cur.count + 1 });
  });
  const disciplines = Array.from(discMap.entries())
    .map(([name, { sum, count }]) => ({ name, score: sum / count }))
    .sort((a, b) => b.score - a.score);
  const weakest = disciplines.length > 0 ? disciplines[disciplines.length - 1] : null;

  /* ── Evolution chart ── */
  const evolutionData = scoredSessions
    .slice().reverse().slice(-10)
    .map(s => ({
      score: s.final_score as number,
      date: new Date(s.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
    }));

  const recentSessions = sessions.slice(0, 5);
  const uniqueDisciplines = new Set(sessions.map(s => s.discipline || s.subject)).size;
  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Candidato';

  return (
    <motion.div variants={container} initial="hidden" animate="show">

      {/* ── Hero Header ───────────────────────────────────────────────── */}
      <motion.div variants={fadeUp} style={{
        position: 'relative',
        paddingBottom: 28,
        marginBottom: 0,
        borderBottom: '1px solid var(--surface-high)',
        overflow: 'hidden',
      }}>
        {/* Subtle red gradient */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(135deg, rgba(230,57,70,0.06) 0%, transparent 55%)',
          pointerEvents: 'none',
        }} />

        <div style={{
          display: 'flex', alignItems: 'flex-end',
          justifyContent: 'space-between', gap: 20,
          position: 'relative',
        }}>
          <div>
            {/* Pulse indicator */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <span style={{ position: 'relative', display: 'inline-flex', width: 8, height: 8 }}>
                <span style={{
                  position: 'absolute', inset: 0, borderRadius: '50%',
                  background: 'var(--primary-red)', opacity: 0.5,
                  animation: 'ping 1.5s cubic-bezier(0,0,0.2,1) infinite',
                }} />
                <span style={{
                  position: 'relative', width: 8, height: 8,
                  borderRadius: '50%', background: 'var(--primary-red)',
                }} />
              </span>
              <span style={{
                fontSize: '0.62rem', textTransform: 'uppercase',
                letterSpacing: '0.14em', color: 'var(--primary-red)',
                fontFamily: 'var(--font-mono)',
              }}>
                Status: Operacional
              </span>
            </div>

            <h1 style={{
              fontFamily: 'var(--font-title)', fontSize: '2rem',
              fontWeight: 800, color: 'var(--text-high)',
              marginBottom: 6, lineHeight: 1.1,
            }}>
              {displayName}
            </h1>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', fontFamily: 'var(--font-body)' }}>
              Preparação Estratégica — Cargo: Delegado de Polícia Civil
            </p>
          </div>

          <motion.button
            onClick={() => navigate('/session/new')}
            whileHover={{ scale: 1.02, boxShadow: '0 0 28px rgba(230,57,70,0.3)' }}
            whileTap={{ scale: 0.97 }}
            className="cursor-pointer"
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '13px 22px', background: 'var(--primary-red)', color: '#fff',
              border: 'none', fontFamily: 'var(--font-title)',
              fontSize: '0.8rem', fontWeight: 700,
              letterSpacing: '0.1em', textTransform: 'uppercase',
              flexShrink: 0,
            }}
          >
            <Play size={13} style={{ fill: 'currentColor' }} />
            Iniciar Nova Simulação
          </motion.button>
        </div>
      </motion.div>

      {/* ── KPI Ribbon ────────────────────────────────────────────────── */}
      <motion.div variants={fadeUp} style={{
        display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
        borderBottom: '1px solid var(--surface-high)',
      }}>
        <KpiTile
          label="Sessões Totais"
          value={isLoading ? '—' : String(sessions.length)}
          trendLabel={weekCount > 0 ? `+${weekCount} esta semana` : 'nenhuma semana'}
          trendDir={weekCount > 0 ? 'up' : 'neutral'}
          icon={Activity}
          loading={isLoading}
        />
        <KpiTile
          label="Taxa de Conclusão"
          value={isLoading ? '—' : sessions.length === 0 ? '—' : `${completionRate}%`}
          trendLabel={completionRate >= 80 ? 'Excelente' : completionRate >= 60 ? 'Estável' : sessions.length === 0 ? '' : 'Atenção'}
          trendDir={completionRate >= 80 ? 'up' : completionRate >= 60 ? 'neutral' : 'down'}
          icon={Target}
          loading={isLoading}
        />
        <KpiTile
          label="Nota Média Geral"
          value={isLoading ? '—' : avgScore !== null ? avgScore.toFixed(1) : '—'}
          trendLabel={
            Math.abs(scoreTrend) > 0.05
              ? `${scoreTrend > 0 ? '+' : ''}${scoreTrend.toFixed(1)} última`
              : 'estável'
          }
          trendDir={scoreTrend > 0.05 ? 'up' : scoreTrend < -0.05 ? 'down' : 'neutral'}
          icon={Shield}
          loading={isLoading}
        />
        <KpiTile
          label="Disciplinas"
          value={isLoading ? '—' : String(uniqueDisciplines)}
          trendLabel={uniqueDisciplines > 0 ? 'estudadas' : 'nenhuma ainda'}
          trendDir={uniqueDisciplines > 0 ? 'up' : 'neutral'}
          icon={BookOpen}
          loading={isLoading}
        />
      </motion.div>

      {/* ── Main Grid ─────────────────────────────────────────────────── */}
      <motion.div variants={fadeUp} style={{
        display: 'grid',
        gridTemplateColumns: '1fr 300px',
        gap: 24,
        marginTop: 28,
      }}>

        {/* Left column: chart + recent sessions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

          {/* Evolution chart */}
          <section style={{
            background: 'var(--surface-low)',
            border: '1px solid var(--surface-high)',
            padding: '22px 20px',
          }}>
            <h2 style={{
              fontFamily: 'var(--font-title)', fontSize: '0.72rem', fontWeight: 700,
              textTransform: 'uppercase', letterSpacing: '0.12em',
              color: 'var(--text-muted)', marginBottom: 20,
            }}>
              Evolução de Desempenho
            </h2>

            {isLoading ? (
              <div style={{ height: 172, background: 'var(--surface-mid)', borderRadius: 2 }} />
            ) : evolutionData.length < 2 ? (
              <div style={{
                height: 172, display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--text-dim)', fontSize: '0.82rem', fontFamily: 'var(--font-body)',
              }}>
                Complete mais sessões para ver a evolução
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={172}>
                <LineChart data={evolutionData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#5B6068', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={false} tickLine={false}
                  />
                  <YAxis
                    domain={[0, 10]} ticks={[0, 5, 7, 10]}
                    tick={{ fill: '#5B6068', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={false} tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#111316', border: '1px solid rgba(240,240,240,0.08)',
                      borderRadius: 2, fontSize: 11, fontFamily: 'JetBrains Mono', color: '#F0F0F0',
                    }}
                    formatter={(v: number) => [`${v.toFixed(1)} / 10`, 'Nota']}
                  />
                  <ReferenceLine y={7} stroke="rgba(45,155,90,0.3)" strokeDasharray="4 4"
                    label={{ value: 'Aprovado', position: 'right', fill: '#2D9B5A', fontSize: 9 }}
                  />
                  <Line
                    type="monotone" dataKey="score"
                    stroke="#E63946" strokeWidth={2}
                    dot={{ fill: '#111316', stroke: '#E63946', strokeWidth: 2, r: 3 }}
                    activeDot={{ fill: '#E63946', stroke: '#0A0C0E', strokeWidth: 2, r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </section>

          {/* Recent sessions */}
          <section>
            <div style={{
              display: 'flex', alignItems: 'center',
              justifyContent: 'space-between', marginBottom: 12,
            }}>
              <h2 style={{
                fontFamily: 'var(--font-title)', fontSize: '0.72rem', fontWeight: 700,
                textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--text-muted)',
              }}>
                Atividade Recente
              </h2>
              <button
                className="cursor-pointer"
                onClick={() => navigate('/historico')}
                style={{
                  display: 'flex', alignItems: 'center', gap: 3,
                  fontSize: '0.72rem', color: 'var(--text-dim)',
                  background: 'none', border: 'none', fontFamily: 'var(--font-body)',
                }}
              >
                Ver tudo <ChevronRight size={11} />
              </button>
            </div>

            <div style={{
              background: 'var(--surface-low)',
              border: '1px solid var(--surface-high)',
              padding: '4px 0',
            }}>
              {isLoading ? (
                [0, 1, 2].map(i => (
                  <div key={i} style={{
                    height: 52, background: 'var(--surface-mid)',
                    margin: '8px 12px', borderRadius: 2,
                  }} />
                ))
              ) : recentSessions.length === 0 ? (
                <div style={{
                  padding: '32px 16px', textAlign: 'center',
                  color: 'var(--text-dim)', fontSize: '0.82rem',
                  fontFamily: 'var(--font-body)',
                }}>
                  Nenhuma sessão ainda.{' '}
                  <button
                    className="cursor-pointer"
                    onClick={() => navigate('/session/new')}
                    style={{
                      color: 'var(--primary-red)', background: 'none',
                      border: 'none', fontFamily: 'inherit',
                    }}
                  >
                    Iniciar a primeira?
                  </button>
                </div>
              ) : (
                recentSessions.map(s => (
                  <SessionRow
                    key={s.id}
                    session={s}
                    onClick={s.status === 'completed'
                      ? () => navigate(`/session/${s.id}/report`)
                      : undefined
                    }
                  />
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right column: discipline radar + focus */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section style={{
            background: 'var(--surface-low)',
            border: '1px solid var(--surface-high)',
            padding: 20,
          }}>
            <h2 style={{
              fontFamily: 'var(--font-title)', fontSize: '0.72rem', fontWeight: 700,
              textTransform: 'uppercase', letterSpacing: '0.12em',
              color: 'var(--text-muted)', marginBottom: 3,
            }}>
              Radar Disciplinar
            </h2>
            <p style={{
              fontSize: '0.69rem', color: 'var(--text-dim)',
              fontFamily: 'var(--font-body)', marginBottom: 18,
            }}>
              Média por disciplina estudada
            </p>

            {isLoading ? (
              [0, 1, 2, 3].map(i => (
                <div key={i} style={{
                  height: 28, background: 'var(--surface-mid)',
                  borderRadius: 2, marginBottom: 14,
                }} />
              ))
            ) : disciplines.length === 0 ? (
              <div style={{
                color: 'var(--text-dim)', fontSize: '0.8rem',
                fontFamily: 'var(--font-body)', padding: '12px 0',
              }}>
                Sem avaliações concluídas ainda.
              </div>
            ) : (
              disciplines.map(d => (
                <DisciplinaBar key={d.name} name={d.name} score={d.score} />
              ))
            )}

            {/* Weakest discipline alert */}
            {!isLoading && weakest && weakest.score < 7 && (
              <div style={{
                marginTop: 16,
                display: 'flex', gap: 10, alignItems: 'flex-start',
                padding: '12px 14px',
                background: 'var(--surface-mid)',
                borderLeft: '2px solid var(--warning)',
              }}>
                <Target size={14} style={{ color: 'var(--warning)', flexShrink: 0, marginTop: 1 }} />
                <div>
                  <div style={{
                    fontSize: '0.73rem', fontWeight: 600,
                    color: 'var(--text-high)', fontFamily: 'var(--font-body)', marginBottom: 3,
                  }}>
                    Foco Recomendado
                  </div>
                  <p style={{
                    fontSize: '0.69rem', color: 'var(--text-muted)',
                    lineHeight: 1.5, fontFamily: 'var(--font-body)',
                  }}>
                    <strong style={{ color: 'var(--text-high)' }}>{weakest.name}</strong>{' '}
                    está abaixo do corte. Simule mais sessões nesta disciplina.
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      </motion.div>

      {/* ── Error state ───────────────────────────────────────────────── */}
      {isError && (
        <motion.div variants={fadeUp} className="form-error" style={{ marginTop: 24 }}>
          Não foi possível carregar os dados. Tente recarregar a página.
        </motion.div>
      )}
    </motion.div>
  );
}
