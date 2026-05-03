import React, { useState } from 'react';
import { MOCK_META, MOCK_EVALUATION } from './_mockData';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import './_group.css';
import './_editorial.css';
import { ChevronDown, ArrowLeft, BarChart3, Clock } from 'lucide-react';

export function EditorialScore() {
  const meta = MOCK_META;
  const evalData = MOCK_EVALUATION;
  
  const getPerformanceLabel = (score: number) => {
    if (score >= 8) return { label: 'EXCELENTE', color: '#10B981' };
    if (score >= 5) return { label: 'EM DESENVOLVIMENTO', color: '#F4A261' };
    return { label: 'REQUER ATENÇÃO', color: '#EF4444' };
  };

  const performance = getPerformanceLabel(evalData.final_score);

  return (
    <div className="min-h-screen bg-[#0A0C0E] text-[#F0F0F0] font-['Outfit',sans-serif] selection:bg-[#E63946] selection:text-white">
      {/* HEADER */}
      <header className="fixed top-0 w-full z-50 px-6 py-4 flex justify-between items-center bg-[#0A0C0E]/80 backdrop-blur-md border-b border-[rgba(240,240,240,0.08)]">
        <button className="flex items-center gap-2 text-[#8A8F98] hover:text-white transition-colors uppercase tracking-widest text-xs font-['Syne',sans-serif]">
          <ArrowLeft size={14} /> Histórico
        </button>
        <div className="font-['Syne',sans-serif] tracking-[0.3em] font-bold text-sm">LAUDO</div>
        <div className="flex items-center gap-4 text-xs font-['JetBrains_Mono',monospace] text-[#5B6068]">
          <span className="flex items-center gap-1"><Clock size={12} /> {format(new Date(meta.completed_at), "dd MMM", { locale: ptBR })}</span>
          <span>·</span>
          <span>{meta.questions_count} QUESTÕES</span>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="editorial-hero px-6 pt-20">
        <div className="editorial-bg-text select-none">{evalData.final_score.toFixed(1)}</div>
        
        <div className="relative z-10 text-center flex flex-col items-center">
          <div className="flex items-baseline justify-center">
            <h1 className="font-['Syne',sans-serif] font-bold text-[8rem] md:text-[10rem] leading-none tracking-tighter">
              {evalData.final_score.toFixed(1)}
            </h1>
            <span className="font-['JetBrains_Mono',monospace] text-[#5B6068] text-2xl md:text-4xl ml-2">/10</span>
          </div>
          
          <div className="editorial-separator"></div>
          
          <h2 
            className="font-['Syne',sans-serif] font-bold uppercase tracking-[0.2em] md:tracking-[0.4em] text-lg md:text-xl mb-8"
            style={{ color: performance.color }}
          >
            {performance.label}
          </h2>
          
          <p className="font-['Outfit',sans-serif] italic text-[#8A8F98] max-w-[600px] text-lg leading-relaxed text-center">
            "{evalData.overall_feedback}"
          </p>
        </div>
      </section>

      <div className="editorial-line"></div>

      <main className="max-w-5xl mx-auto px-6 py-20 space-y-32">
        {/* MAPA DE COMPETÊNCIAS */}
        <section>
          <div className="flex items-center gap-4 mb-12">
            <BarChart3 className="text-[#E63946]" />
            <h3 className="font-['Syne',sans-serif] text-2xl uppercase tracking-widest">Mapa de Competências</h3>
          </div>
          
          <div className="space-y-6">
            {evalData.turns_analysis.map((turn) => (
              <div key={turn.turn_number} className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="font-['JetBrains_Mono',monospace] text-sm text-[#8A8F98] w-full md:w-1/3 truncate">
                  {turn.topic}
                </div>
                <div className="flex-1 h-12 bg-[rgba(240,240,240,0.04)] relative">
                  <div 
                    className="absolute top-0 left-0 h-full bg-[rgba(230,57,70,0.2)] border-r-2 border-[#E63946] transition-all duration-1000 ease-out"
                    style={{ width: `${(turn.score / 10) * 100}%` }}
                  />
                </div>
                <div className="font-['JetBrains_Mono',monospace] text-xl font-bold w-16 text-right">
                  {turn.score.toFixed(1)}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* INSIGHTS */}
        <section>
          <h3 className="font-['Syne',sans-serif] text-2xl uppercase tracking-widest mb-12 border-b border-[rgba(240,240,240,0.08)] pb-4">
            Insights Editoriais
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {evalData.insights.map((insight, idx) => {
              const typeLabels = {
                strength: 'PONTO FORTE',
                weakness: 'VULNERABILIDADE',
                critical_omission: 'OMISSÃO CRÍTICA'
              };
              return (
                <div key={idx} className={`editorial-card ${insight.type}`}>
                  <div className="font-['JetBrains_Mono',monospace] text-[10px] tracking-widest mb-3 opacity-60">
                    {typeLabels[insight.type as keyof typeof typeLabels]}
                  </div>
                  <p className="text-sm leading-relaxed text-[#D0D4DC]">
                    {insight.text}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ANÁLISE POR QUESTÃO */}
        <section>
          <h3 className="font-['Syne',sans-serif] text-4xl uppercase tracking-widest mb-16 text-center">
            Análise por Questão
          </h3>
          
          <div className="space-y-12">
            {evalData.turns_analysis.map((turn) => (
              <QuestionAccordion key={turn.turn_number} turn={turn} />
            ))}
          </div>
        </section>

        {/* AGENDA DE ESTUDOS */}
        <section>
          <h3 className="font-['Syne',sans-serif] text-[3rem] font-bold uppercase tracking-tighter mb-4 text-[#E63946]">
            Agenda
          </h3>
          <div className="editorial-line mb-12"></div>
          
          <div className="space-y-16">
            {evalData.study_agenda.map((item, idx) => (
              <div key={idx} className="relative pl-6 md:pl-12 border-l border-[rgba(240,240,240,0.08)]">
                <div className="absolute -left-3 top-0">
                  {item.priority === 'alta' && <div className="w-6 h-6 bg-[#EF4444] rounded-full flex items-center justify-center text-xs font-bold text-white">!</div>}
                  {item.priority === 'media' && <div className="w-6 h-6 bg-[#F4A261] rounded-full border-4 border-[#0A0C0E]"></div>}
                  {item.priority === 'baixa' && <div className="w-6 h-6 bg-[#10B981] rounded-full border-4 border-[#0A0C0E]"></div>}
                </div>
                
                <h4 className="font-['Syne',sans-serif] text-2xl font-bold mb-4">{item.topico}</h4>
                <p className="text-[#8A8F98] text-lg leading-relaxed mb-6 max-w-3xl">
                  {item.descricao}
                </p>
                
                {item.referencias.length > 0 && (
                  <div className="pt-4 border-t border-[rgba(240,240,240,0.08)] inline-block">
                    <span className="font-['JetBrains_Mono',monospace] text-xs text-[#5B6068] uppercase mb-2 block">Referências</span>
                    <ul className="space-y-1">
                      {item.referencias.map((ref, i) => (
                        <li key={i} className="text-sm font-serif italic text-[#D0D4DC]">{ref}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ACTIONS */}
        <section className="pt-20 border-t border-[rgba(230,57,70,0.3)] flex flex-col md:flex-row justify-center gap-6">
          <button className="px-8 py-4 bg-[#E63946] text-white font-['Syne',sans-serif] font-bold uppercase tracking-widest hover:bg-[#D90429] transition-colors">
            Nova Simulação
          </button>
          <button className="px-8 py-4 border border-[rgba(240,240,240,0.2)] text-white font-['Syne',sans-serif] font-bold uppercase tracking-widest hover:bg-[rgba(255,255,255,0.05)] transition-colors">
            Ver Histórico
          </button>
          <button className="px-8 py-4 border border-[rgba(240,240,240,0.2)] text-white font-['Syne',sans-serif] font-bold uppercase tracking-widest hover:bg-[rgba(255,255,255,0.05)] transition-colors">
            Dashboard
          </button>
        </section>
      </main>
    </div>
  );
}

function QuestionAccordion({ turn }: { turn: any }) {
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <div className="group">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full grid grid-cols-1 md:grid-cols-[120px_1fr_80px] gap-6 items-start text-left cursor-pointer hover:bg-[rgba(255,255,255,0.02)] p-4 -mx-4 transition-colors rounded-sm"
      >
        <div className="font-['Syne',sans-serif] text-5xl font-bold text-[#3A3F48] group-hover:text-[#E63946] transition-colors">
          Q{String(turn.turn_number).padStart(2, '0')}
        </div>
        
        <div>
          <h4 className="font-['Syne',sans-serif] text-xl md:text-2xl font-medium mb-2 pr-8">
            {turn.topic}
          </h4>
          <p className="text-[#8A8F98] text-sm md:text-base line-clamp-2 pr-8">
            {turn.question_text}
          </p>
        </div>
        
        <div className="flex flex-col items-end gap-2">
          <div className="font-['JetBrains_Mono',monospace] text-2xl font-bold bg-[#111316] px-3 py-1 border border-[rgba(240,240,240,0.08)]">
            {turn.score.toFixed(1)}
          </div>
          <ChevronDown 
            className={`text-[#5B6068] transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} 
            size={20} 
          />
        </div>
      </button>

      <div className={`editorial-accordion-content ${isOpen ? 'open' : ''}`}>
        <div className="editorial-accordion-inner">
          <div className="pt-8 pb-12 md:pl-[144px] md:pr-[104px]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              
              <div>
                <h5 className="font-['JetBrains_Mono',monospace] text-xs text-[#E63946] uppercase tracking-widest mb-4">Feedback Editorial</h5>
                <p className="text-[#D0D4DC] leading-relaxed mb-8">
                  {turn.feedback}
                </p>
                
                {turn.doctrine_references.length > 0 && (
                  <div>
                    <h5 className="font-['JetBrains_Mono',monospace] text-xs text-[#5B6068] uppercase tracking-widest mb-3">Doutrina & Jurisprudência</h5>
                    <ul className="space-y-2">
                      {turn.doctrine_references.map((ref: string, i: number) => (
                        <li key={i} className="text-sm font-serif italic text-[#8A8F98] border-l-2 border-[rgba(240,240,240,0.1)] pl-3">
                          {ref}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              
              <div className="space-y-8 bg-[#111316] p-6 border border-[rgba(240,240,240,0.04)]">
                <div>
                  <h5 className="font-['JetBrains_Mono',monospace] text-xs text-[#10B981] uppercase tracking-widest mb-3">Pontos Atingidos</h5>
                  <ul className="space-y-2">
                    {turn.key_points_hit.map((pt: string, i: number) => (
                      <li key={i} className="flex gap-2 text-sm text-[#D0D4DC]">
                        <span className="text-[#10B981]">✓</span> {pt}
                      </li>
                    ))}
                  </ul>
                </div>
                
                {turn.key_points_missed.length > 0 && (
                  <div>
                    <h5 className="font-['JetBrains_Mono',monospace] text-xs text-[#EF4444] uppercase tracking-widest mb-3">Omissões</h5>
                    <ul className="space-y-2">
                      {turn.key_points_missed.map((pt: string, i: number) => (
                        <li key={i} className="flex gap-2 text-sm text-[#D0D4DC]">
                          <span className="text-[#EF4444]">×</span> {pt}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              
            </div>
          </div>
        </div>
      </div>
      
      <div className="h-px bg-[rgba(240,240,240,0.08)] w-full"></div>
    </div>
  );
}