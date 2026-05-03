import React from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Play, Activity, Target, Shield, Clock, CheckCircle, CircleDashed, ChevronRight } from 'lucide-react';
import './_group.css';

const MOCK_SESSIONS = [
  { id: 1, subject: "Inquérito Policial", discipline: "Direito Processual Penal", difficulty: "difícil", questions_count: 5, status: "completed", created_at: "2025-04-28", final_score: 8.2 },
  { id: 2, subject: "Prisão em Flagrante", discipline: "Direito Processual Penal", difficulty: "médio", questions_count: 5, status: "completed", created_at: "2025-04-25", final_score: 6.5 },
  { id: 3, subject: "Habeas Corpus", discipline: "Direito Constitucional", difficulty: "fácil", questions_count: 3, status: "completed", created_at: "2025-04-22", final_score: 9.0 },
  { id: 4, subject: "Lei de Drogas", discipline: "Legislação Especial", difficulty: "difícil", questions_count: 5, status: "in_progress", created_at: "2025-04-30", final_score: null },
  { id: 5, subject: "Crimes contra a Administração", discipline: "Direito Penal", difficulty: "médio", questions_count: 4, status: "completed", created_at: "2025-04-20", final_score: 7.1 },
];

const MOCK_EVOLUTION = [
  { date: '01/04', score: 6.0 },
  { date: '05/04', score: 6.5 },
  { date: '10/04', score: 6.2 },
  { date: '15/04', score: 7.0 },
  { date: '20/04', score: 7.1 },
  { date: '22/04', score: 9.0 },
  { date: '25/04', score: 6.5 },
  { date: '28/04', score: 8.2 },
];

const MOCK_DISCIPLINES = [
  { name: "Dir. Processual Penal", score: 7.35 },
  { name: "Dir. Constitucional", score: 9.0 },
  { name: "Legislação Especial", score: 6.8 },
  { name: "Direito Penal", score: 7.1 },
];

function KpiTile({ label, value, trend, trendLabel, icon: Icon }: { label: string, value: string, trend: "up" | "down" | "neutral", trendLabel: string, icon: any }) {
  return (
    <div className="flex flex-col p-5 border-l border-t-0 border-r-0 border-b-0 border-[var(--surface-hi)] bg-[var(--surface-low)]" style={{ fontFamily: 'var(--font-outfit)' }}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4 text-[var(--text-mid)]" />
        <span className="text-xs uppercase tracking-wider text-[var(--text-mid)] font-medium">{label}</span>
      </div>
      <div className="flex items-baseline gap-3">
        <span className="text-3xl font-light text-[var(--text-hi)]" style={{ fontFamily: 'var(--font-mono)' }}>{value}</span>
        <span className={`text-xs ${trend === 'up' ? 'text-[var(--success)]' : trend === 'down' ? 'text-[var(--primary-red)]' : 'text-[var(--text-mid)]'}`}>
          {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '—'} {trendLabel}
        </span>
      </div>
    </div>
  );
}

function DisciplinaBar({ name, score }: { name: string, score: number }) {
  const getScoreColor = (s: number) => {
    if (s >= 8.0) return 'var(--success)';
    if (s >= 7.0) return 'var(--warning)';
    return 'var(--primary-red)';
  };

  const percentage = (score / 10) * 100;
  const color = getScoreColor(score);

  return (
    <div className="flex flex-col gap-1.5 mb-4" style={{ fontFamily: 'var(--font-outfit)' }}>
      <div className="flex justify-between items-center text-sm">
        <span className="text-[var(--text-hi)]">{name}</span>
        <span className="font-medium" style={{ color, fontFamily: 'var(--font-mono)' }}>{score.toFixed(1)}</span>
      </div>
      <div className="h-1.5 w-full bg-[var(--surface-mid)] overflow-hidden">
        <div 
          className="h-full transition-all duration-1000 ease-out" 
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

function SessionRow({ session }: { session: any }) {
  const isCompleted = session.status === 'completed';
  const getScoreColor = (s: number | null) => {
    if (!s) return 'var(--text-mid)';
    if (s >= 8.0) return 'var(--success)';
    if (s >= 7.0) return 'var(--warning)';
    return 'var(--primary-red)';
  };

  return (
    <div className="flex items-center gap-4 py-3 border-b border-[var(--surface-hi)] last:border-0 hover:bg-[var(--surface-mid)] transition-colors px-2 -mx-2" style={{ fontFamily: 'var(--font-outfit)' }}>
      <div className="flex-shrink-0">
        {isCompleted ? (
          <CheckCircle className="w-5 h-5 text-[var(--text-mid)]" />
        ) : (
          <CircleDashed className="w-5 h-5 text-[var(--accent-blue)]" />
        )}
      </div>
      
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-[var(--text-hi)] truncate">{session.subject}</span>
          {!isCompleted && (
            <span className="text-[10px] px-1.5 py-0.5 uppercase tracking-wider bg-[var(--surface-hi)] text-[var(--accent-blue)] rounded-sm">Em andamento</span>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs text-[var(--text-mid)]">
          <span>{session.discipline}</span>
          <span className="w-1 h-1 rounded-full bg-[var(--surface-hi)]"></span>
          <span>{session.difficulty}</span>
          <span className="w-1 h-1 rounded-full bg-[var(--surface-hi)]"></span>
          <span>{session.questions_count} qts</span>
        </div>
      </div>
      
      <div className="flex-shrink-0 text-right">
        {isCompleted ? (
          <div className="flex flex-col items-end">
            <span className="text-sm font-medium" style={{ color: getScoreColor(session.final_score), fontFamily: 'var(--font-mono)' }}>
              {session.final_score.toFixed(1)}
            </span>
            <span className="text-[10px] text-[var(--text-lo)]">{session.created_at}</span>
          </div>
        ) : (
          <button className="flex items-center gap-1 text-xs text-[var(--accent-blue)] hover:text-white transition-colors">
            Retomar <ChevronRight className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
}

export function Comando() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text-hi)] flex flex-col">
      {/* Cinematic Header */}
      <div className="relative pt-24 pb-16 px-8 border-b border-[var(--surface-hi)] overflow-hidden">
        {/* Subtle red gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-[rgba(230,57,70,0.05)] to-transparent pointer-events-none" />
        
        <div className="max-w-6xl mx-auto relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--primary-red)] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--primary-red)]"></span>
              </span>
              <span className="text-xs uppercase tracking-widest text-[var(--primary-red)]" style={{ fontFamily: 'var(--font-mono)' }}>
                Status: Operacional
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white" style={{ fontFamily: 'var(--font-syne)' }}>
              Dr. Ricardo Andrade
            </h1>
            <p className="mt-3 text-[var(--text-mid)] max-w-xl text-lg" style={{ fontFamily: 'var(--font-outfit)' }}>
              Preparação Estratégica — Cargo: Delegado de Polícia Civil
            </p>
          </div>
          
          <button className="group flex items-center justify-center gap-3 bg-[var(--primary-red)] text-white px-8 py-4 hover:bg-red-700 transition-all uppercase tracking-wider text-sm font-medium flex-shrink-0" style={{ fontFamily: 'var(--font-outfit)' }}>
            <Play className="w-4 h-4 fill-current group-hover:scale-110 transition-transform" />
            Iniciar Nova Simulação
          </button>
        </div>
      </div>

      {/* KPI Ribbon */}
      <div className="border-b border-[var(--surface-hi)] bg-[var(--surface-low)]">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4">
          <KpiTile label="Sessões Totais" value="42" trend="up" trendLabel="+3 esta semana" icon={Activity} />
          <KpiTile label="Taxa de Conclusão" value="88%" trend="neutral" trendLabel="Estável" icon={Target} />
          <KpiTile label="Nota Média Geral" value="7.6" trend="up" trendLabel="+0.4 do mês ant." icon={Shield} />
          <KpiTile label="Tempo Médio/Qtd" value="3m12s" trend="down" trendLabel="-15s otimização" icon={Clock} />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 max-w-6xl mx-auto w-full p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column (Chart) */}
        <div className="lg:col-span-2 flex flex-col gap-8">
          <section className="bg-[var(--surface-low)] border border-[var(--surface-hi)] p-6 flex flex-col h-[400px]">
            <header className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-medium text-white uppercase tracking-wider" style={{ fontFamily: 'var(--font-syne)' }}>
                Evolução de Desempenho
              </h2>
              <select className="bg-[var(--surface-hi)] border-none text-xs text-[var(--text-hi)] p-2 outline-none uppercase tracking-wider cursor-pointer" style={{ fontFamily: 'var(--font-outfit)' }}>
                <option>Últimos 30 dias</option>
                <option>Últimos 3 meses</option>
                <option>Geral</option>
              </select>
            </header>
            
            <div className="flex-1 w-full min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={MOCK_EVOLUTION} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis 
                    dataKey="date" 
                    stroke="var(--text-lo)" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    fontFamily="var(--font-mono)"
                  />
                  <YAxis 
                    domain={[0, 10]} 
                    stroke="var(--text-lo)" 
                    fontSize={10} 
                    tickLine={false} 
                    axisLine={false}
                    fontFamily="var(--font-mono)"
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--surface-mid)', borderColor: 'var(--surface-hi)', fontFamily: 'var(--font-outfit)' }}
                    itemStyle={{ color: 'var(--text-hi)' }}
                    labelStyle={{ color: 'var(--text-mid)', marginBottom: '4px' }}
                  />
                  <ReferenceLine y={7.0} stroke="var(--text-lo)" strokeDasharray="3 3" label={{ position: 'insideTopLeft', value: 'Corte Aprov. (7.0)', fill: 'var(--text-mid)', fontSize: 10 }} />
                  <Line 
                    type="monotone" 
                    dataKey="score" 
                    stroke="var(--primary-red)" 
                    strokeWidth={2} 
                    dot={{ fill: 'var(--surface-low)', stroke: 'var(--primary-red)', strokeWidth: 2, r: 4 }}
                    activeDot={{ fill: 'var(--primary-red)', stroke: 'var(--bg)', strokeWidth: 2, r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-medium text-white uppercase tracking-wider mb-4" style={{ fontFamily: 'var(--font-syne)' }}>
              Atividade Recente
            </h2>
            <div className="bg-[var(--surface-low)] border border-[var(--surface-hi)] p-4">
              {MOCK_SESSIONS.map(session => (
                <SessionRow key={session.id} session={session} />
              ))}
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-8">
          <section className="bg-[var(--surface-low)] border border-[var(--surface-hi)] p-6">
            <header className="mb-6">
              <h2 className="text-lg font-medium text-white uppercase tracking-wider" style={{ fontFamily: 'var(--font-syne)' }}>
                Radar Disciplinar
              </h2>
              <p className="text-xs text-[var(--text-mid)] mt-1" style={{ fontFamily: 'var(--font-outfit)' }}>
                Média de pontuação por matéria
              </p>
            </header>
            
            <div className="flex flex-col gap-2">
              {MOCK_DISCIPLINES.map(disc => (
                <DisciplinaBar key={disc.name} name={disc.name} score={disc.score} />
              ))}
            </div>
            
            <div className="mt-6 pt-4 border-t border-[var(--surface-hi)]">
              <div className="flex items-start gap-3 bg-[var(--surface-mid)] p-4 border-l-2 border-[var(--warning)]">
                <Target className="w-5 h-5 text-[var(--warning)] flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-[var(--text-hi)]" style={{ fontFamily: 'var(--font-outfit)' }}>Foco Recomendado</h4>
                  <p className="text-xs text-[var(--text-mid)] mt-1 leading-relaxed" style={{ fontFamily: 'var(--font-outfit)' }}>
                    Seu desempenho em <strong className="text-white font-medium">Legislação Especial</strong> está abaixo da nota de corte (7.0). Sugerimos direcionar a próxima simulação para este tema.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>

      </div>
    </div>
  );
}
