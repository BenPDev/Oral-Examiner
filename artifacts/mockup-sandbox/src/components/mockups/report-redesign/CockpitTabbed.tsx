import React, { useState } from 'react';
import { MOCK_META, MOCK_EVALUATION } from './_mockData';
import { ChevronRight, ChevronDown, CheckCircle2, AlertCircle, XCircle, Zap, ListTodo, BookOpen, Clock, Target, CalendarDays, ChevronLeft, LayoutDashboard, History, Plus } from 'lucide-react';
import './_group.css';
import './_cockpit.css';

export function CockpitTabbed() {
  const [activeTab, setActiveTab] = useState<'veredicto' | 'questoes' | 'agenda'>('veredicto');

  // Helper functions
  const getTierColor = (score: number) => {
    if (score >= 8) return 'text-[#10B981]'; // Green
    if (score >= 5) return 'text-[#F4A261]'; // Amber
    return 'text-[#EF4444]'; // Red
  };

  const getTierLabel = (score: number) => {
    if (score >= 8) return 'APTO';
    if (score >= 5) return 'EM DESENVOLVIMENTO';
    return 'CRÍTICO';
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'strength': return <CheckCircle2 className="w-4 h-4 text-[#10B981]" />;
      case 'weakness': return <AlertCircle className="w-4 h-4 text-[#F4A261]" />;
      case 'critical_omission': return <XCircle className="w-4 h-4 text-[#EF4444]" />;
      default: return null;
    }
  };

  const getInsightBorder = (type: string) => {
    switch (type) {
      case 'strength': return 'border-l-[#10B981]';
      case 'weakness': return 'border-l-[#F4A261]';
      case 'critical_omission': return 'border-l-[#EF4444]';
      default: return 'border-l-transparent';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'alta': return 'text-[#EF4444] bg-[#EF4444]/10 border-[#EF4444]/20';
      case 'media': return 'text-[#F4A261] bg-[#F4A261]/10 border-[#F4A261]/20';
      case 'baixa': return 'text-[#10B981] bg-[#10B981]/10 border-[#10B981]/20';
      default: return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0C0E] text-[#F0F0F0] font-sans selection:bg-[#E63946]/30">
      
      {/* HEADER COCKPIT */}
      <header className="sticky top-0 z-50 bg-[#111316] border-b border-[rgba(240,240,240,0.08)]">
        {/* Top Info Bar */}
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse"></span>
              <h1 className="font-heading font-bold text-xl uppercase tracking-wider text-[#F0F0F0]">
                Simulação Terminada
              </h1>
            </div>
            
            <div className="hidden md:flex items-center gap-4 text-xs font-mono text-[#8A8F98]">
              <div className="flex items-center gap-1">
                <Target className="w-3 h-3" />
                <span>{MOCK_META.subject} &middot; {MOCK_META.discipline}</span>
              </div>
              <div className="flex items-center gap-1">
                <ListTodo className="w-3 h-3" />
                <span>{MOCK_META.questions_count} Qs</span>
              </div>
              <div className="flex items-center gap-1">
                <CalendarDays className="w-3 h-3" />
                <span>{new Date(MOCK_META.completed_at).toLocaleDateString('pt-BR')}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 px-3 py-1.5 text-xs font-mono text-[#8A8F98] hover:text-[#F0F0F0] hover:bg-[#1A1C1E] border border-[rgba(240,240,240,0.08)] transition-colors cockpit-card-clip">
              <History className="w-3 h-3" />
              <span className="hidden sm:inline">Histórico</span>
            </button>
            <button className="flex items-center gap-2 px-3 py-1.5 text-xs font-mono text-[#8A8F98] hover:text-[#F0F0F0] hover:bg-[#1A1C1E] border border-[rgba(240,240,240,0.08)] transition-colors cockpit-card-clip">
              <LayoutDashboard className="w-3 h-3" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
            <button className="flex items-center gap-2 px-4 py-1.5 text-xs font-mono font-bold text-white bg-[#E63946] hover:bg-[#E63946]/90 transition-colors cockpit-card-clip">
              <Plus className="w-3 h-3" />
              <span>Nova</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex px-6 pt-2 gap-8 font-heading text-sm uppercase tracking-widest font-bold">
          <button 
            onClick={() => setActiveTab('veredicto')}
            className={`pb-3 flex items-center gap-2 transition-all ${activeTab === 'veredicto' ? 'cockpit-tab-active' : 'cockpit-tab-inactive'}`}
          >
            <Zap className="w-4 h-4" />
            Veredicto
          </button>
          <button 
            onClick={() => setActiveTab('questoes')}
            className={`pb-3 flex items-center gap-2 transition-all ${activeTab === 'questoes' ? 'cockpit-tab-active' : 'cockpit-tab-inactive'}`}
          >
            <ListTodo className="w-4 h-4" />
            Por Questão
          </button>
          <button 
            onClick={() => setActiveTab('agenda')}
            className={`pb-3 flex items-center gap-2 transition-all ${activeTab === 'agenda' ? 'cockpit-tab-active' : 'cockpit-tab-inactive'}`}
          >
            <BookOpen className="w-4 h-4" />
            Agenda
          </button>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="max-w-7xl mx-auto p-6 lg:p-10">
        
        {/* ABA 1: VEREDICTO */}
        {activeTab === 'veredicto' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            
            {/* Top 2 Columns */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
              
              {/* Left Col: Score & Feedback */}
              <div className="bg-[#111316] border border-[rgba(240,240,240,0.08)] p-8 cockpit-panel relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#E63946]/5 rounded-full blur-3xl"></div>
                
                <div className="flex items-start gap-8">
                  {/* Score Circle */}
                  <div className="relative shrink-0 flex items-center justify-center w-32 h-32 rounded-full border-4 border-[#1A1C1E]">
                    <svg className="absolute inset-0 w-full h-full -rotate-90">
                      <circle
                        cx="60" cy="60" r="58"
                        fill="none"
                        stroke={MOCK_EVALUATION.final_score >= 8 ? '#10B981' : MOCK_EVALUATION.final_score >= 5 ? '#F4A261' : '#EF4444'}
                        strokeWidth="4"
                        strokeDasharray={`${(MOCK_EVALUATION.final_score / 10) * 364} 364`}
                        className="transition-all duration-1000 ease-out"
                        transform="translate(4,4)"
                      />
                    </svg>
                    <div className="text-center">
                      <div className="font-heading font-bold text-5xl tracking-tighter text-[#F0F0F0]">
                        {MOCK_EVALUATION.final_score.toFixed(1)}
                      </div>
                      <div className="font-mono text-[10px] text-[#8A8F98] uppercase">Score</div>
                    </div>
                  </div>

                  {/* Tier & Feedback */}
                  <div>
                    <div className="mb-4">
                      <div className="font-mono text-xs text-[#8A8F98] mb-1">Status do Sistema</div>
                      <div className={`font-mono font-bold text-sm tracking-widest flex items-center gap-2 ${getTierColor(MOCK_EVALUATION.final_score)}`}>
                        <span className="w-2 h-2 rounded-full bg-current"></span>
                        {getTierLabel(MOCK_EVALUATION.final_score)}
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="font-heading text-lg font-bold mb-2">Parecer Global</h3>
                      <p className="text-[#8A8F98] text-sm leading-relaxed">
                        {MOCK_EVALUATION.overall_feedback}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Col: Competency Map */}
              <div className="bg-[#111316] border border-[rgba(240,240,240,0.08)] p-8 cockpit-panel">
                <h3 className="font-heading font-bold text-lg mb-6 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-[#E63946]"></span>
                  Mapa de Competências
                </h3>
                
                <div className="space-y-5">
                  {MOCK_EVALUATION.turns_analysis.map((turn, idx) => (
                    <div key={idx}>
                      <div className="flex justify-between font-mono text-xs mb-2">
                        <span className="text-[#F0F0F0] truncate max-w-[70%]">{turn.topic}</span>
                        <span className={getTierColor(turn.score)}>{turn.score.toFixed(1)}/10</span>
                      </div>
                      <div className="h-1.5 w-full bg-[#1A1C1E] rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full cockpit-progress-bar ${
                            turn.score >= 8 ? 'bg-[#10B981]' : turn.score >= 5 ? 'bg-[#F4A261]' : 'bg-[#EF4444]'
                          }`}
                          style={{ '--progress': `${(turn.score / 10) * 100}%` } as React.CSSProperties}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Insights Grid */}
            <div>
              <h3 className="font-heading font-bold text-xl mb-6 flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#E63946]"></span>
                Diagnóstico Tático
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {MOCK_EVALUATION.insights.map((insight, idx) => (
                  <div 
                    key={idx} 
                    className={`bg-[#111316] border-y border-r border-[rgba(240,240,240,0.08)] border-l-2 p-5 flex gap-4 cockpit-card-clip ${getInsightBorder(insight.type)}`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {getInsightIcon(insight.type)}
                    </div>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#8A8F98] mb-1.5">
                        {insight.type.replace('_', ' ')}
                      </div>
                      <p className="text-sm text-[#F0F0F0] leading-relaxed">
                        {insight.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ABA 2: POR QUESTÃO */}
        {activeTab === 'questoes' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto">
            <div className="space-y-4">
              {MOCK_EVALUATION.turns_analysis.map((turn, idx) => {
                const [isOpen, setIsOpen] = useState(idx === 0);
                
                return (
                  <div key={idx} className="bg-[#111316] border border-[rgba(240,240,240,0.08)] cockpit-card-clip">
                    
                    {/* Accordion Header */}
                    <button 
                      onClick={() => setIsOpen(!isOpen)}
                      className="w-full flex items-center justify-between p-5 hover:bg-[#1A1C1E] transition-colors text-left"
                    >
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        <div className="font-mono font-bold text-sm bg-[#1A1C1E] text-[#E63946] px-2 py-1 rounded">
                          Q{turn.turn_number.toString().padStart(2, '0')}
                        </div>
                        <h4 className="font-heading font-bold text-base truncate pr-4 text-[#F0F0F0]">
                          {turn.topic}
                        </h4>
                        <div className="hidden md:flex flex-1 items-center px-4 opacity-30">
                          <div className="h-px w-full border-t border-dashed border-[#F0F0F0]"></div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-6 shrink-0 ml-4">
                        <div className={`font-mono font-bold text-sm ${getTierColor(turn.score)}`}>
                          {turn.score.toFixed(1)}/10
                        </div>
                        <div className="text-[#8A8F98]">
                          {isOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                        </div>
                      </div>
                    </button>

                    {/* Accordion Content */}
                    {isOpen && (
                      <div className="p-6 border-t border-[rgba(240,240,240,0.08)] bg-[#0A0C0E]/50">
                        
                        <div className="mb-8">
                          <h5 className="font-mono text-xs uppercase tracking-widest text-[#8A8F98] mb-3">Estrutura Argumentativa</h5>
                          <p className="text-sm text-[#F0F0F0] leading-relaxed">
                            {turn.argumentation_structure}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                          {/* Hits */}
                          <div>
                            <h5 className="font-mono text-xs uppercase tracking-widest text-[#10B981] mb-4 flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4" /> Pontos Atingidos
                            </h5>
                            <ul className="space-y-3">
                              {turn.key_points_hit.map((hit, hIdx) => (
                                <li key={hIdx} className="text-sm text-[#8A8F98] flex items-start gap-3">
                                  <span className="text-[#10B981] mt-1 text-[10px]">■</span>
                                  {hit}
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Misses */}
                          <div>
                            <h5 className="font-mono text-xs uppercase tracking-widest text-[#EF4444] mb-4 flex items-center gap-2">
                              <XCircle className="w-4 h-4" /> Pontos Omitidos
                            </h5>
                            <ul className="space-y-3">
                              {turn.key_points_missed.map((miss, mIdx) => (
                                <li key={mIdx} className="text-sm text-[#8A8F98] flex items-start gap-3">
                                  <span className="text-[#EF4444] mt-1 text-[10px]">■</span>
                                  {miss}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        
                        {turn.doctrine_references && turn.doctrine_references.length > 0 && (
                          <div className="pt-6 border-t border-[rgba(240,240,240,0.08)]">
                            <h5 className="font-mono text-xs uppercase tracking-widest text-[#8A8F98] mb-4">Referências Doutrinárias & Jurisprudenciais</h5>
                            <div className="flex flex-wrap gap-2">
                              {turn.doctrine_references.map((ref, rIdx) => (
                                <span key={rIdx} className="inline-flex items-center px-2.5 py-1 text-xs font-mono bg-[#1A1C1E] border border-[rgba(240,240,240,0.08)] text-[#F0F0F0] rounded-sm">
                                  {ref}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ABA 3: AGENDA */}
        {activeTab === 'agenda' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto">
            <h3 className="font-heading font-bold text-xl mb-8 flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-[#E63946]"></span>
              Plano de Ação
            </h3>

            <div className="space-y-4">
              {MOCK_EVALUATION.study_agenda.map((item, idx) => (
                <div key={idx} className="bg-[#111316] border border-[rgba(240,240,240,0.08)] p-6 cockpit-card-clip flex flex-col sm:flex-row gap-6">
                  
                  {/* Priority Indicator */}
                  <div className="shrink-0 flex sm:flex-col items-center sm:items-start gap-4 sm:gap-1 w-24">
                    <span className="font-mono text-[10px] uppercase text-[#8A8F98]">Prioridade</span>
                    <div className={`font-heading font-bold text-4xl leading-none ${
                      item.priority === 'alta' ? 'text-[#EF4444]' : 
                      item.priority === 'media' ? 'text-[#F4A261]' : 'text-[#10B981]'
                    }`}>
                      {item.priority.charAt(0).toUpperCase()}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1">
                    <h4 className="font-heading font-bold text-lg text-[#F0F0F0] mb-2">{item.topico}</h4>
                    <p className="text-sm text-[#8A8F98] leading-relaxed mb-6">
                      {item.descricao}
                    </p>

                    {item.referencias && item.referencias.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {item.referencias.map((ref, rIdx) => (
                          <span 
                            key={rIdx}
                            className={`inline-flex items-center px-2.5 py-1 text-[10px] font-mono border rounded-sm uppercase tracking-wider ${getPriorityColor(item.priority)}`}
                          >
                            {ref}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  
                </div>
              ))}
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
