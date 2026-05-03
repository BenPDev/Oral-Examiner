import React from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Play, TrendingUp, AlertTriangle, CheckCircle2, Clock, Calendar, Hash, Target, ArrowRight, Activity, BookOpen, AlertCircle } from 'lucide-react';
import './_group.css';

const SESSIONS = [
  { id: 1, subject: "Inquérito Policial", discipline: "Direito Processual Penal", difficulty: "difícil", questions_count: 5, status: "completed", created_at: "2025-04-28", final_score: 8.2 },
  { id: 2, subject: "Prisão em Flagrante", discipline: "Direito Processual Penal", difficulty: "médio", questions_count: 5, status: "completed", created_at: "2025-04-25", final_score: 6.5 },
  { id: 3, subject: "Habeas Corpus", discipline: "Direito Constitucional", difficulty: "fácil", questions_count: 3, status: "completed", created_at: "2025-04-22", final_score: 9.0 },
  { id: 4, subject: "Lei de Drogas", discipline: "Legislação Especial", difficulty: "difícil", questions_count: 5, status: "in_progress", created_at: "2025-04-30", final_score: null },
  { id: 5, subject: "Crimes contra a Administração", discipline: "Direito Penal", difficulty: "médio", questions_count: 4, status: "completed", created_at: "2025-04-20", final_score: 7.1 },
];

const PERFORMANCE_DATA = [
  { date: '15/04', score: 6.0 },
  { date: '18/04', score: 6.5 },
  { date: '20/04', score: 7.1 },
  { date: '22/04', score: 9.0 },
  { date: '25/04', score: 6.5 },
  { date: '28/04', score: 8.2 },
];

const DISCIPLINES = [
  { name: 'Dir. Constitucional', score: 9.0, color: 'var(--success)' },
  { name: 'Dir. Processual Penal', score: 7.35, color: 'var(--warning)' },
  { name: 'Direito Penal', score: 7.1, color: 'var(--warning)' },
  { name: 'Legislação Especial', score: 6.8, color: 'var(--primary-red)' },
];

const PRIORITIES = [
  { subject: 'Lei de Drogas', level: 'high', type: 'Revisão Urgente' },
  { subject: 'Prisão em Flagrante', level: 'medium', type: 'Prática Recomendada' },
  { subject: 'Crimes contra a Vida', level: 'medium', type: 'Consolidação' },
];

export function Tatico() {
  const averageScore = 7.7;
  const circumference = 2 * Math.PI * 60; // r=60
  const strokeDashoffset = circumference - (averageScore / 10) * circumference;

  return (
    <div className="min-h-screen font-outfit text-[var(--text-hi)] bg-[var(--bg)] p-4 sm:p-6 lg:p-8" style={{ backgroundColor: 'var(--bg)', color: 'var(--text-hi)' }}>
      <div className="max-w-[1400px] mx-auto flex flex-col lg:flex-row gap-6">
        
        {/* Left Column: Principal Content */}
        <div className="flex-1 flex flex-col gap-6 lg:w-[65%]">
          
          {/* Header */}
          <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end pb-4 border-b border-[var(--surface-mid)]">
            <div>
              <p className="font-mono text-[var(--accent-blue)] text-xs uppercase tracking-widest mb-1">Painel Tático Operacional</p>
              <h1 className="font-syne text-3xl font-bold tracking-tight">Dr. Ricardo Andrade</h1>
            </div>
            <div className="mt-4 sm:mt-0 flex items-center gap-2 text-[var(--text-mid)] font-mono text-xs">
              <Calendar className="w-4 h-4" />
              <span>30 ABR 2025</span>
              <span className="text-[var(--text-lo)]">|</span>
              <Clock className="w-4 h-4" />
              <span>14:32 BRT</span>
            </div>
          </header>

          {/* Chart Section */}
          <section className="bg-[var(--surface-low)] border border-[var(--surface-mid)] rounded-xl p-5">
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-syne text-lg font-semibold flex items-center gap-2">
                <Activity className="w-4 h-4 text-[var(--text-mid)]" />
                Evolução de Desempenho
              </h2>
              <span className="font-mono text-xs px-2 py-1 bg-[var(--surface-mid)] rounded text-[var(--text-mid)]">ÚLTIMAS 6 SESSÕES</span>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={PERFORMANCE_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="date" stroke="var(--text-lo)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-lo)" fontSize={12} tickLine={false} axisLine={false} domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--surface-hi)', border: '1px solid var(--surface-mid)', borderRadius: '4px', color: 'var(--text-hi)' }}
                    itemStyle={{ color: 'var(--accent-blue)' }}
                  />
                  <ReferenceLine y={7.0} stroke="var(--text-lo)" strokeDasharray="3 3" />
                  <Line type="monotone" dataKey="score" stroke="var(--accent-blue)" strokeWidth={2} dot={{ fill: 'var(--surface-hi)', stroke: 'var(--accent-blue)', strokeWidth: 2, r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Discipline Breakdown */}
            <section className="bg-[var(--surface-low)] border border-[var(--surface-mid)] rounded-xl p-5">
              <h2 className="font-syne text-lg font-semibold flex items-center gap-2 mb-5">
                <Target className="w-4 h-4 text-[var(--text-mid)]" />
                Eficiência por Disciplina
              </h2>
              <div className="space-y-4">
                {DISCIPLINES.map((d, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-[var(--text-hi)]">{d.name}</span>
                      <span className="font-mono text-[var(--text-mid)]">{d.score.toFixed(1)}</span>
                    </div>
                    <div className="h-1.5 w-full bg-[var(--surface-mid)] rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-1000"
                        style={{ width: `${(d.score / 10) * 100}%`, backgroundColor: d.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Agenda de Estudos */}
            <section className="bg-[var(--surface-low)] border border-[var(--surface-mid)] rounded-xl p-5">
              <h2 className="font-syne text-lg font-semibold flex items-center gap-2 mb-5">
                <AlertTriangle className="w-4 h-4 text-[var(--warning)]" />
                Agenda de Foco
              </h2>
              <div className="space-y-3">
                {PRIORITIES.map((p, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded bg-[var(--surface-mid)] border-l-2" style={{ borderLeftColor: p.level === 'high' ? 'var(--primary-red)' : 'var(--warning)' }}>
                    <div>
                      <p className="text-sm font-medium">{p.subject}</p>
                      <p className="text-xs text-[var(--text-mid)] mt-0.5">{p.type}</p>
                    </div>
                    {p.level === 'high' ? (
                      <AlertCircle className="w-4 h-4 text-[var(--primary-red)]" />
                    ) : (
                      <BookOpen className="w-4 h-4 text-[var(--warning)]" />
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Recent Sessions */}
          <section className="bg-[var(--surface-low)] border border-[var(--surface-mid)] rounded-xl overflow-hidden">
            <div className="p-4 border-b border-[var(--surface-mid)] bg-[var(--surface-mid)]/30 flex justify-between items-center">
              <h2 className="font-syne text-lg font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--text-mid)]" />
                Últimas Simulações
              </h2>
              <button className="text-xs font-mono text-[var(--accent-blue)] hover:text-white transition-colors flex items-center gap-1">
                VER TODAS <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="divide-y divide-[var(--surface-mid)]">
              {SESSIONS.slice(0, 4).map((session) => (
                <div key={session.id} className="p-4 flex items-center justify-between hover:bg-[var(--surface-mid)]/50 transition-colors">
                  <div className="flex-1 min-w-0 pr-4">
                    <p className="font-medium text-sm truncate">{session.subject}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-[var(--text-mid)]">
                      <span className="font-mono">{session.created_at}</span>
                      <span className="text-[var(--text-lo)]">•</span>
                      <span className="truncate">{session.discipline}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {session.status === 'completed' ? (
                      <div className="text-right">
                        <div className="font-mono text-lg font-bold" style={{ color: session.final_score && session.final_score >= 8 ? 'var(--success)' : session.final_score && session.final_score >= 6 ? 'var(--warning)' : 'var(--primary-red)' }}>
                          {session.final_score?.toFixed(1)}
                        </div>
                        <div className="text-[10px] uppercase tracking-wider text-[var(--text-lo)]">Nota Final</div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--accent-blue)]/10 text-[var(--accent-blue)] text-xs font-mono border border-[var(--accent-blue)]/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-blue)] animate-pulse" />
                        EM ANDAMENTO
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

        </div>

        {/* Right Column: Sidebar Status */}
        <div className="lg:w-[35%] flex flex-col gap-6">
          <div className="bg-[var(--surface-low)] border border-[var(--surface-mid)] rounded-xl p-6 flex flex-col items-center sticky top-6">
            
            <p className="font-mono text-[var(--text-mid)] text-xs uppercase tracking-widest w-full text-center mb-6">Status Operacional</p>
            
            {/* SVG Gauge */}
            <div className="relative w-40 h-40 flex items-center justify-center mb-6">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 140 140">
                <circle cx="70" cy="70" r="60" fill="transparent" stroke="var(--surface-mid)" strokeWidth="12" />
                <circle 
                  cx="70" 
                  cy="70" 
                  r="60" 
                  fill="transparent" 
                  stroke="var(--accent-blue)" 
                  strokeWidth="12" 
                  strokeDasharray={circumference} 
                  strokeDashoffset={strokeDashoffset} 
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-4xl font-bold tracking-tighter text-white">{averageScore.toFixed(1)}</span>
                <span className="text-xs text-[var(--text-mid)] font-mono uppercase">Média Geral</span>
              </div>
            </div>

            {/* Tier Badge */}
            <div className="px-4 py-1.5 rounded-full bg-[var(--success)]/10 border border-[var(--success)]/30 text-[var(--success)] text-sm font-medium flex items-center gap-2 mb-8">
              <CheckCircle2 className="w-4 h-4" />
              Desempenho Estável
            </div>

            {/* Mini-stats */}
            <div className="grid grid-cols-2 gap-3 w-full mb-8">
              <div className="bg-[var(--surface-mid)] p-3 rounded-lg flex flex-col items-center text-center border border-[var(--surface-hi)]">
                <Hash className="w-4 h-4 text-[var(--text-lo)] mb-1" />
                <span className="font-mono text-xl font-bold">12</span>
                <span className="text-[10px] text-[var(--text-mid)] uppercase tracking-wider">Total</span>
              </div>
              <div className="bg-[var(--surface-mid)] p-3 rounded-lg flex flex-col items-center text-center border border-[var(--surface-hi)]">
                <CheckCircle2 className="w-4 h-4 text-[var(--text-lo)] mb-1" />
                <span className="font-mono text-xl font-bold">10</span>
                <span className="text-[10px] text-[var(--text-mid)] uppercase tracking-wider">Concluídas</span>
              </div>
            </div>

            {/* Primary CTA */}
            <button className="w-full py-4 px-6 bg-[var(--primary-red)] hover:bg-[#ff4d5a] text-white font-syne font-bold text-lg rounded-lg transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(230,57,70,0.3)] hover:shadow-[0_0_30px_rgba(230,57,70,0.5)] active:scale-[0.98]">
              <Play className="w-5 h-5 fill-current" />
              INICIAR SIMULAÇÃO
            </button>
            <p className="text-[10px] text-[var(--text-lo)] font-mono uppercase mt-4 text-center">
              A próxima simulação será focada em Legislação Especial
            </p>

          </div>
        </div>

      </div>
    </div>
  );
}
