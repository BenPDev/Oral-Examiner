import React, { useState } from 'react';
import { MOCK_META, MOCK_EVALUATION } from './_mockData';
import { ChevronDown, ChevronRight } from 'lucide-react';
import './_group.css';
import './_laudo.css';

export function LaudoPericial() {
  const [openQuestion, setOpenQuestion] = useState<number | null>(0);

  const getPerformanceLabel = (score: number) => {
    if (score < 5) return 'INSUFICIENTE';
    if (score <= 7) return 'EM DESENVOLVIMENTO';
    return 'APTO';
  };

  const getPriorityCode = (priority: string) => {
    switch (priority) {
      case 'alta': return '[A]';
      case 'media': return '[M]';
      case 'baixa': return '[B]';
      default: return '[?]';
    }
  };
  
  const getInsightColor = (type: string) => {
    if (type === 'strength') return 'text-[#10B981]';
    if (type === 'weakness') return 'text-[#F4A261]';
    return 'text-[#EF4444]';
  };

  const SectionTitle = ({ num, title }: { num: number; title: string }) => (
    <div className="flex items-center gap-3 mb-6">
      <h2 className="font-['JetBrains_Mono'] text-[0.6rem] uppercase tracking-[0.2em] text-[#E63946] flex-shrink-0">
        §{num} — {title}
      </h2>
      <div className="h-[1px] w-full bg-[#E63946]/20"></div>
    </div>
  );

  return (
    <div className="bg-[#0A0C0E] text-[#F0F0F0] font-['Outfit'] min-h-screen p-4 sm:p-8 md:p-12">
      <div className="max-w-3xl mx-auto border border-[rgba(240,240,240,0.08)] bg-[#0A0C0E] shadow-2xl relative">
        
        {/* Header - Identificação */}
        <div className="p-8 sm:p-12 border-b border-[rgba(240,240,240,0.08)]">
          <SectionTitle num={1} title="IDENTIFICAÇÃO DA SESSÃO" />
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 font-['JetBrains_Mono'] text-xs">
            <div>
              <div className="text-[#5B6068] mb-1">DATA/HORA</div>
              <div>{new Date(MOCK_META.completed_at).toLocaleString('pt-BR')}</div>
            </div>
            <div>
              <div className="text-[#5B6068] mb-1">MATÉRIA</div>
              <div className="uppercase">{MOCK_META.discipline}</div>
            </div>
            <div>
              <div className="text-[#5B6068] mb-1">DIFICULDADE</div>
              <div className="uppercase">{MOCK_META.difficulty}</div>
            </div>
            <div>
              <div className="text-[#5B6068] mb-1">QTD. QUESTÕES</div>
              <div>{MOCK_META.questions_count.toString().padStart(2, '0')}</div>
            </div>
          </div>
        </div>

        {/* Veredicto */}
        <div className="p-8 sm:p-12 border-b border-[rgba(240,240,240,0.08)] flex flex-col items-center">
          <SectionTitle num={2} title="VEREDICTO ANALÍTICO" />
          
          <div className="my-12">
            <div className="laudo-stamp">
              <div className="font-['Syne'] text-6xl font-bold text-[#E63946] leading-none mb-2">
                {MOCK_EVALUATION.final_score.toFixed(1)}
              </div>
              <div className="font-['JetBrains_Mono'] text-[0.65rem] tracking-[0.1em] text-[#E63946] font-bold">
                {getPerformanceLabel(MOCK_EVALUATION.final_score)}
              </div>
            </div>
          </div>
          
          <p className="text-[#8A8F98] text-sm leading-relaxed text-center max-w-xl">
            {MOCK_EVALUATION.overall_feedback}
          </p>
        </div>

        {/* Mapa de Competências */}
        <div className="p-8 sm:p-12 border-b border-[rgba(240,240,240,0.08)]">
          <SectionTitle num={3} title="MAPA DE COMPETÊNCIAS" />
          
          <table className="laudo-table font-['JetBrains_Mono'] text-xs">
            <thead>
              <tr>
                <th className="w-[50%]">TÓPICO</th>
                <th className="w-[15%] text-right">SCORE</th>
                <th className="w-[35%]">BARRA</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_EVALUATION.turns_analysis.map((turn, idx) => (
                <tr key={idx}>
                  <td className="uppercase text-[#8A8F98]">{turn.topic}</td>
                  <td className="text-right">{turn.score.toFixed(1)}</td>
                  <td>
                    <div className="h-1 w-full bg-[rgba(240,240,240,0.08)]">
                      <div 
                        className="h-full bg-[#8A8F98]" 
                        style={{ width: `${(turn.score / 10) * 100}%` }}
                      ></div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Insights */}
        <div className="p-8 sm:p-12 border-b border-[rgba(240,240,240,0.08)]">
          <SectionTitle num={4} title="ANÁLISE FUNDAMENTADA" />
          
          <div className="space-y-4">
            {MOCK_EVALUATION.insights.map((insight, idx) => (
              <div key={idx} className="flex gap-4 items-start">
                <span className={`mt-1 text-[0.5rem] ${getInsightColor(insight.type)}`}>■</span>
                <p className="text-sm text-[#F0F0F0] leading-relaxed">
                  {insight.text}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Análise por Questão */}
        <div className="p-8 sm:p-12 border-b border-[rgba(240,240,240,0.08)]">
          <SectionTitle num={5} title="AUTO DE EXAME (POR QUESTÃO)" />
          
          <div className="space-y-2 font-['JetBrains_Mono']">
            {MOCK_EVALUATION.turns_analysis.map((turn, idx) => {
              const isOpen = openQuestion === idx;
              return (
                <div key={idx} className="border border-[rgba(240,240,240,0.08)]">
                  <button 
                    onClick={() => setOpenQuestion(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between p-4 text-left hover:bg-[rgba(240,240,240,0.02)] transition-colors"
                  >
                    <span className="text-[0.7rem] uppercase tracking-wider text-[#F0F0F0]">
                      QUESTÃO {turn.turn_number.toString().padStart(2, '0')} — {turn.topic} — {turn.score.toFixed(1)}/10
                    </span>
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#5B6068]" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#5B6068]" />
                    )}
                  </button>
                  
                  {isOpen && (
                    <div className="p-4 border-t border-[rgba(240,240,240,0.08)] text-sm font-['Outfit'] space-y-6">
                      <div>
                        <div className="font-['JetBrains_Mono'] text-[0.65rem] text-[#5B6068] mb-2 uppercase tracking-widest">Enunciado</div>
                        <p className="text-[#8A8F98] italic border-l-2 border-[rgba(240,240,240,0.08)] pl-4">"{turn.question_text}"</p>
                      </div>
                      
                      <div>
                        <div className="font-['JetBrains_Mono'] text-[0.65rem] text-[#5B6068] mb-2 uppercase tracking-widest">Parecer</div>
                        <p className="text-[#F0F0F0] leading-relaxed">{turn.feedback}</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <div className="font-['JetBrains_Mono'] text-[0.65rem] text-[#10B981] mb-2 uppercase tracking-widest">Acertos Registrados</div>
                          <ul className="space-y-1">
                            {turn.key_points_hit.map((pt, i) => (
                              <li key={i} className="text-xs text-[#8A8F98] flex gap-2">
                                <span className="text-[#10B981]">+</span> {pt}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="font-['JetBrains_Mono'] text-[0.65rem] text-[#EF4444] mb-2 uppercase tracking-widest">Omissões Críticas</div>
                          <ul className="space-y-1">
                            {turn.key_points_missed.map((pt, i) => (
                              <li key={i} className="text-xs text-[#8A8F98] flex gap-2">
                                <span className="text-[#EF4444]">-</span> {pt}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {turn.doctrine_references.length > 0 && (
                        <div>
                          <div className="font-['JetBrains_Mono'] text-[0.65rem] text-[#5B6068] mb-2 uppercase tracking-widest">Fundamentação Doutrinária / Jurisprudencial</div>
                          <div className="text-xs text-[#8A8F98] font-['JetBrains_Mono'] flex flex-wrap gap-2">
                            {turn.doctrine_references.map((ref, i) => (
                              <span key={i} className="px-2 py-1 bg-[rgba(240,240,240,0.04)] border border-[rgba(240,240,240,0.08)]">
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

        {/* Diretrizes Futuras */}
        <div className="p-8 sm:p-12 border-b border-[rgba(240,240,240,0.08)]">
          <SectionTitle num={6} title="DIRETRIZES FUTURAS" />
          
          <div className="space-y-4 font-['JetBrains_Mono'] text-sm">
            {MOCK_EVALUATION.study_agenda.map((item, idx) => (
              <div key={idx} className="flex gap-4 p-4 border border-[rgba(240,240,240,0.08)] bg-[rgba(240,240,240,0.01)]">
                <div className={`font-bold ${
                  item.priority === 'alta' ? 'text-[#EF4444]' : 
                  item.priority === 'media' ? 'text-[#F4A261]' : 'text-[#5B6068]'
                }`}>
                  {getPriorityCode(item.priority)}
                </div>
                <div>
                  <div className="uppercase text-[#F0F0F0] mb-1 text-xs">{item.topico}</div>
                  <div className="font-['Outfit'] text-[#8A8F98] mb-3">{item.descricao}</div>
                  <div className="flex gap-2 text-[0.65rem] text-[#5B6068] uppercase">
                    Ref: {item.referencias.join(' // ')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-8 sm:p-12 flex flex-wrap gap-4 justify-center font-['JetBrains_Mono'] text-xs uppercase tracking-widest">
          <button className="px-8 py-4 bg-[#E63946] text-white hover:bg-[#E63946]/90 transition-colors">
            Nova Simulação
          </button>
          <button className="px-8 py-4 border border-[rgba(240,240,240,0.2)] text-[#F0F0F0] hover:bg-[rgba(240,240,240,0.05)] transition-colors">
            Ver Histórico
          </button>
          <button className="px-8 py-4 text-[#8A8F98] hover:text-[#F0F0F0] transition-colors">
            Dashboard
          </button>
        </div>

      </div>
    </div>
  );
}
