import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronRight, Cpu, Database, Undo2 } from 'lucide-react';

// --- Types ---
type Mode = 'ai' | 'curated' | null;
type Area = string | null;
type Difficulty = string | null;
type Banca = string | null;
type QuestionCount = number | null;

interface ConfigState {
  mode: Mode;
  area: Area;
  difficulty: Difficulty;
  banca: Banca;
  count: QuestionCount;
}

// --- Data ---
const AI_SUBJECTS = [
  { id: 'Direito Penal', icon: '⚖' },
  { id: 'Processo Penal', icon: '🔍' },
  { id: 'Direito Constitucional', icon: '📜' },
  { id: 'Legislação Especial', icon: '⚡' },
  { id: 'Direito Administrativo', icon: '🏛' },
  { id: 'Criminologia', icon: '🧠' }
];

const DIFFICULTIES = [
  { id: 'Padrão', color: '#2D9B5A', desc: 'Perguntas diretas e objetivas.' },
  { id: 'Difícil', color: '#F4A261', desc: 'Casos práticos complexos.' },
  { id: 'Banca Real', color: '#E63946', desc: 'Nível máximo de exigência.' }
];

const BANCAS = ['CESPE', 'FCC', 'VUNESP', 'FUNDEP', 'Banca Própria'];

const QUESTION_COUNTS = [3, 4, 5, 6, 8, 10];

export function Wizard() {
  const [stepIndex, setStepIndex] = useState(0);
  const [config, setConfig] = useState<ConfigState>({
    mode: null,
    area: null,
    difficulty: null,
    banca: null,
    count: null
  });

  // Flow logic
  const stepsAI = ['mode', 'area', 'difficulty', 'banca', 'count'];
  const stepsCurated = ['mode', 'area', 'count'];
  
  const currentFlow = config.mode === 'curated' ? stepsCurated : stepsAI;
  const currentStepId = currentFlow[stepIndex] || 'done';
  const totalSteps = currentFlow.length;

  const handleNext = () => {
    if (stepIndex < totalSteps) {
      setStepIndex(s => s + 1);
    }
  };

  const handleBack = () => {
    if (stepIndex > 0) {
      setStepIndex(s => s - 1);
    }
  };

  const handleReset = () => {
    setConfig({ mode: null, area: null, difficulty: null, banca: null, count: null });
    setStepIndex(0);
  };

  const updateConfig = (key: keyof ConfigState, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  // Render Helpers
  const renderSummaryChips = () => {
    if (stepIndex === 0) return null;

    const chips = [];
    if (config.mode && stepIndex > currentFlow.indexOf('mode')) {
      chips.push(
        <div key="mode" className="summary-chip" onClick={() => setStepIndex(currentFlow.indexOf('mode'))}>
          <span className="chip-label">Modo</span>
          <span className="chip-value">{config.mode === 'ai' ? 'IA' : 'Curado'}</span>
        </div>
      );
    }
    if (config.area && stepIndex > currentFlow.indexOf('area')) {
      chips.push(
        <div key="area" className="summary-chip" onClick={() => setStepIndex(currentFlow.indexOf('area'))}>
          <span className="chip-label">Área</span>
          <span className="chip-value">{config.area}</span>
        </div>
      );
    }
    if (config.difficulty && stepIndex > currentFlow.indexOf('difficulty')) {
      chips.push(
        <div key="diff" className="summary-chip" onClick={() => setStepIndex(currentFlow.indexOf('difficulty'))}>
          <span className="chip-label">Dificuldade</span>
          <span className="chip-value">{config.difficulty}</span>
        </div>
      );
    }
    if (config.banca && stepIndex > currentFlow.indexOf('banca')) {
      chips.push(
        <div key="banca" className="summary-chip" onClick={() => setStepIndex(currentFlow.indexOf('banca'))}>
          <span className="chip-label">Banca</span>
          <span className="chip-value">{config.banca}</span>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap gap-2 mb-8 animate-fade-in">
        {chips}
      </div>
    );
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600&family=Syne:wght@400;500;600;700;800&display=swap');

        .wizard-container {
          background-color: #0A0C0E;
          min-height: 100vh;
          color: #F0F0F0;
          font-family: 'Outfit', sans-serif;
          display: flex;
          flex-direction: column;
        }

        .font-syne {
          font-family: 'Syne', sans-serif;
        }

        .surface {
          background-color: #111316;
          border: 1px solid rgba(240, 240, 240, 0.08);
        }
        
        .surface-hover:hover {
          background-color: #1A1C1E;
          border-color: rgba(240, 240, 240, 0.15);
        }

        .text-muted { color: #8A8F98; }
        .text-dim { color: #5B6068; }
        
        .summary-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 100px;
          background: rgba(240, 240, 240, 0.05);
          border: 1px solid rgba(240, 240, 240, 0.1);
          font-size: 0.85rem;
          cursor: pointer;
          transition: all 0.2s;
        }
        .summary-chip:hover {
          background: rgba(240, 240, 240, 0.1);
        }
        .chip-label { color: #8A8F98; }
        .chip-value { color: #F0F0F0; font-weight: 500; }

        .selection-tile {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 20px;
          border-radius: 12px;
          background-color: #111316;
          border: 1px solid rgba(240, 240, 240, 0.08);
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .selection-tile:hover {
          background-color: #1A1C1E;
          transform: translateY(-2px);
        }
        .selection-tile[data-selected="true"] {
          border-color: #E63946;
          background-color: rgba(230, 57, 70, 0.05);
        }

        .grid-tile {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          padding: 24px 16px;
          border-radius: 12px;
          background-color: #111316;
          border: 1px solid rgba(240, 240, 240, 0.08);
          cursor: pointer;
          text-align: center;
          transition: all 0.2s;
        }
        .grid-tile:hover {
          background-color: #1A1C1E;
          border-color: rgba(240, 240, 240, 0.2);
        }
        .grid-tile[data-selected="true"] {
          border-color: #E63946;
          background-color: rgba(230, 57, 70, 0.05);
        }

        .primary-btn {
          background-color: #E63946;
          color: white;
          border: none;
          padding: 16px 32px;
          border-radius: 8px;
          font-weight: 600;
          font-size: 1.1rem;
          cursor: pointer;
          transition: all 0.2s;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .primary-btn:hover {
          background-color: #f04b58;
          transform: translateY(-1px);
        }
        .primary-btn:disabled {
          background-color: #2a2d32;
          color: #5B6068;
          cursor: not-allowed;
          transform: none;
        }

        .animate-slide-up {
          animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        
        .animate-fade-in {
          animation: fadeIn 0.3s ease-out forwards;
        }

        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>

      <div className="wizard-container p-6 md:p-12 lg:p-24">
        {/* Header / Progress */}
        <header className="max-w-3xl w-full mx-auto mb-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {stepIndex > 0 && currentStepId !== 'done' && (
              <button 
                onClick={handleBack}
                className="w-10 h-10 rounded-full flex items-center justify-center surface surface-hover text-muted hover:text-white transition-colors"
              >
                <Undo2 size={18} />
              </button>
            )}
            <div>
              <div className="text-dim text-sm tracking-widest uppercase mb-1">Tribuna Virtual</div>
              {currentStepId !== 'done' ? (
                <div className="flex items-baseline gap-2">
                  <span className="font-syne text-3xl font-bold text-white">
                    {String(stepIndex + 1).padStart(2, '0')}
                  </span>
                  <span className="text-muted font-syne text-xl">/ {String(totalSteps).padStart(2, '0')}</span>
                </div>
              ) : (
                <div className="font-syne text-2xl font-bold text-[#E63946]">Pronto</div>
              )}
            </div>
          </div>
          
          <button onClick={handleReset} className="text-sm text-dim hover:text-white transition-colors">
            Reiniciar
          </button>
        </header>

        {/* Main Content Area */}
        <main className="max-w-3xl w-full mx-auto flex-1 flex flex-col">
          {renderSummaryChips()}

          <div className="animate-slide-up flex-1" key={currentStepId}>
            {currentStepId === 'mode' && (
              <div>
                <h1 className="font-syne text-4xl md:text-5xl font-bold mb-4">Escolha a dinâmica</h1>
                <p className="text-xl text-muted mb-12">Como você prefere ser avaliado hoje?</p>

                <div className="flex flex-col gap-4">
                  <div 
                    className="selection-tile"
                    data-selected={config.mode === 'ai'}
                    onClick={() => { updateConfig('mode', 'ai'); handleNext(); }}
                  >
                    <div className="w-12 h-12 rounded-full bg-[#1A1C1E] flex items-center justify-center text-[#E63946]">
                      <Cpu size={24} />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-medium mb-1">Gerada por IA</h3>
                      <p className="text-muted text-sm">Perguntas inéditas geradas em tempo real com base no seu perfil.</p>
                    </div>
                    {config.mode === 'ai' && <CheckCircle2 className="text-[#E63946]" />}
                  </div>

                  <div 
                    className="selection-tile"
                    data-selected={config.mode === 'curated'}
                    onClick={() => { updateConfig('mode', 'curated'); handleNext(); }}
                  >
                    <div className="w-12 h-12 rounded-full bg-[#1A1C1E] flex items-center justify-center text-white">
                      <Database size={24} />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-medium mb-1">Banco Curado</h3>
                      <p className="text-muted text-sm">Questões de concursos anteriores filtradas pelo algoritmo de repetição espaçada.</p>
                    </div>
                    {config.mode === 'curated' && <CheckCircle2 className="text-white" />}
                  </div>
                </div>
              </div>
            )}

            {currentStepId === 'area' && (
              <div>
                <h1 className="font-syne text-4xl md:text-5xl font-bold mb-4">Qual a área do Direito?</h1>
                <p className="text-xl text-muted mb-12">Selecione a disciplina principal da simulação.</p>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {AI_SUBJECTS.map(subj => (
                    <div 
                      key={subj.id}
                      className="grid-tile"
                      data-selected={config.area === subj.id}
                      onClick={() => updateConfig('area', subj.id)}
                    >
                      <div className="text-3xl mb-2">{subj.icon}</div>
                      <div className="font-medium text-sm">{subj.id}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-12 flex justify-end">
                  <button 
                    className="primary-btn" 
                    disabled={!config.area}
                    onClick={handleNext}
                  >
                    Continuar <ArrowRight size={20} />
                  </button>
                </div>
              </div>
            )}

            {currentStepId === 'difficulty' && (
              <div>
                <h1 className="font-syne text-4xl md:text-5xl font-bold mb-4">Nível de exigência</h1>
                <p className="text-xl text-muted mb-12">Ajuste o rigor do examinador.</p>

                <div className="flex flex-col gap-4">
                  {DIFFICULTIES.map(diff => (
                    <div 
                      key={diff.id}
                      className="selection-tile"
                      data-selected={config.difficulty === diff.id}
                      onClick={() => updateConfig('difficulty', diff.id)}
                    >
                      <div 
                        className="w-4 h-4 rounded-full" 
                        style={{ backgroundColor: diff.color }}
                      />
                      <div className="flex-1">
                        <h3 className="text-xl font-medium mb-1">{diff.id}</h3>
                        <p className="text-muted text-sm">{diff.desc}</p>
                      </div>
                      {config.difficulty === diff.id && <CheckCircle2 className="text-[#E63946]" />}
                    </div>
                  ))}
                </div>

                <div className="mt-12 flex justify-end">
                  <button 
                    className="primary-btn" 
                    disabled={!config.difficulty}
                    onClick={handleNext}
                  >
                    Continuar <ArrowRight size={20} />
                  </button>
                </div>
              </div>
            )}

            {currentStepId === 'banca' && (
              <div>
                <h1 className="font-syne text-4xl md:text-5xl font-bold mb-4">Perfil da Banca</h1>
                <p className="text-xl text-muted mb-12">Simule o estilo de cobrança de uma banca específica.</p>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {BANCAS.map(banca => (
                    <div 
                      key={banca}
                      className="grid-tile"
                      data-selected={config.banca === banca}
                      onClick={() => updateConfig('banca', banca)}
                    >
                      <div className="font-medium text-lg">{banca}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-12 flex justify-end">
                  <button 
                    className="primary-btn" 
                    disabled={!config.banca}
                    onClick={handleNext}
                  >
                    Continuar <ArrowRight size={20} />
                  </button>
                </div>
              </div>
            )}

            {currentStepId === 'count' && (
              <div>
                <h1 className="font-syne text-4xl md:text-5xl font-bold mb-4">Quantas perguntas?</h1>
                <p className="text-xl text-muted mb-12">Duração estimada baseada no número de questões.</p>

                <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
                  {QUESTION_COUNTS.map(num => (
                    <div 
                      key={num}
                      className="grid-tile !py-8"
                      data-selected={config.count === num}
                      onClick={() => updateConfig('count', num)}
                    >
                      <div className="font-syne text-4xl font-bold">{num}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-12 flex justify-end">
                  <button 
                    className="primary-btn" 
                    disabled={!config.count}
                    onClick={handleNext}
                  >
                    Revisar Simulação <ArrowRight size={20} />
                  </button>
                </div>
              </div>
            )}

            {currentStepId === 'done' && (
              <div className="flex flex-col items-center justify-center text-center py-12">
                <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center text-[#E63946] mb-8">
                  <CheckCircle2 size={40} />
                </div>
                <h1 className="font-syne text-4xl md:text-5xl font-bold mb-4">Tudo pronto.</h1>
                <p className="text-xl text-muted mb-12 max-w-md">
                  Sua sala de arguição virtual foi configurada com sucesso. Prepare-se.
                </p>

                <div className="w-full max-w-sm surface p-6 rounded-xl mb-12 text-left">
                  <div className="flex justify-between py-3 border-b border-white/5">
                    <span className="text-muted">Modo</span>
                    <span className="font-medium text-white">{config.mode === 'ai' ? 'IA' : 'Curado'}</span>
                  </div>
                  <div className="flex justify-between py-3 border-b border-white/5">
                    <span className="text-muted">Área</span>
                    <span className="font-medium text-white">{config.area}</span>
                  </div>
                  {config.mode === 'ai' && (
                    <>
                      <div className="flex justify-between py-3 border-b border-white/5">
                        <span className="text-muted">Dificuldade</span>
                        <span className="font-medium text-white">{config.difficulty}</span>
                      </div>
                      <div className="flex justify-between py-3 border-b border-white/5">
                        <span className="text-muted">Banca</span>
                        <span className="font-medium text-white">{config.banca}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between py-3">
                    <span className="text-muted">Questões</span>
                    <span className="font-medium text-white">{config.count}</span>
                  </div>
                </div>

                <button className="primary-btn w-full max-w-sm justify-center py-4 text-xl">
                  Iniciar Simulação
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
    </>
  );
}
