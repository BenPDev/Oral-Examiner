import { useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  Mic,
  FileText,
  PlayCircle,
  Award,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
} from 'lucide-react';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { AuthContext } from '../../contexts/AuthContext';

// ── Types ──────────────────────────────────────────────────────────────────────

interface Step {
  icon: React.ReactNode;
  eyebrow: string;
  title: React.ReactNode;
  description: string;
  hint: string;
  hintTarget: string;
  visual: React.ReactNode;
}

// ── Step visuals ───────────────────────────────────────────────────────────────

function DashboardPreview() {
  return (
    <div style={{
      background: 'var(--surface-low)',
      borderRadius: 10,
      overflow: 'hidden',
      border: '1px solid rgba(255,255,255,0.07)',
    }}>
      <div style={{
        display: 'flex', gap: 6, padding: '8px 10px',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        {[0,1,2,3].map(i => (
          <div key={i} style={{
            flex: 1, height: 28, borderRadius: 6,
            background: i === 0
              ? 'linear-gradient(135deg, rgba(230,57,70,0.25), rgba(107,127,240,0.15))'
              : 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.06)',
          }} />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, padding: 10 }}>
        <div style={{ flex: 3, height: 64, borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }} />
        <div style={{ flex: 2, height: 64, borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }} />
      </div>
      <div style={{ padding: '0 10px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {[0,1,2].map(i => (
          <div key={i} style={{
            height: 18, borderRadius: 4,
            background: 'rgba(255,255,255,0.03)',
            width: `${80 - i*12}%`,
          }} />
        ))}
      </div>
      {/* Highlight ring */}
      <div style={{
        position: 'absolute', inset: -2,
        borderRadius: 12,
        border: '2px solid rgba(230,57,70,0.5)',
        pointerEvents: 'none',
        boxShadow: '0 0 16px rgba(230,57,70,0.2)',
      }} />
    </div>
  );
}

function SidebarPreview() {
  const items = ['Dashboard', 'Nova Sessão', 'Histórico', 'Relatórios'];
  return (
    <div style={{
      background: 'var(--surface-low)',
      borderRadius: 10,
      overflow: 'hidden',
      border: '1px solid rgba(255,255,255,0.07)',
      display: 'flex',
    }}>
      <div style={{
        width: 120, background: '#0A0C0E',
        borderRight: '1px solid rgba(255,255,255,0.06)',
        padding: '8px 0',
        display: 'flex', flexDirection: 'column', gap: 2,
      }}>
        {items.map((label, i) => (
          <div key={i} style={{
            padding: '6px 10px',
            fontSize: 9, color: i === 1 ? '#E63946' : 'rgba(255,255,255,0.35)',
            fontFamily: 'var(--font-body)',
            background: i === 1 ? 'rgba(230,57,70,0.08)' : 'transparent',
            borderLeft: i === 1 ? '2px solid #E63946' : '2px solid transparent',
            display: 'flex', alignItems: 'center', gap: 5,
          }}>
            {i === 1 && <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#E63946', flexShrink: 0 }} />}
            {label}
          </div>
        ))}
      </div>
      <div style={{ flex: 1, padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ height: 30, borderRadius: 6, background: 'linear-gradient(135deg, rgba(230,57,70,0.2), rgba(107,127,240,0.1))', border: '1px solid rgba(230,57,70,0.3)' }} />
        <div style={{ height: 50, borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }} />
      </div>
      <div style={{
        position: 'absolute', inset: -2,
        borderRadius: 12,
        border: '2px solid rgba(230,57,70,0.5)',
        pointerEvents: 'none',
        boxShadow: '0 0 16px rgba(230,57,70,0.2)',
      }} />
    </div>
  );
}

function MicPreview() {
  return (
    <div style={{
      background: 'var(--surface-low)',
      borderRadius: 10,
      overflow: 'hidden',
      border: '1px solid rgba(255,255,255,0.07)',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', gap: 8, padding: 14,
    }}>
      <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)', fontFamily: 'var(--font-body)', textTransform: 'uppercase', letterSpacing: 2 }}>Aguardando resposta</div>
      <div style={{
        width: 44, height: 44, borderRadius: '50%',
        background: 'linear-gradient(135deg, #E63946, #c0283a)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 0 0 6px rgba(230,57,70,0.15), 0 0 0 12px rgba(230,57,70,0.06)',
      }}>
        <Mic size={18} color="white" />
      </div>
      <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', height: 20 }}>
        {[4,7,12,9,14,8,5,10,7,4].map((h, i) => (
          <div key={i} style={{
            width: 3, height: h, borderRadius: 2,
            background: `rgba(230,57,70,${0.4 + (h/14)*0.6})`,
          }} />
        ))}
      </div>
      <div style={{
        position: 'absolute', inset: -2,
        borderRadius: 12,
        border: '2px solid rgba(230,57,70,0.5)',
        pointerEvents: 'none',
        boxShadow: '0 0 16px rgba(230,57,70,0.2)',
      }} />
    </div>
  );
}

function ReportPreview() {
  const disciplines = ['Dir. Penal', 'Dir. Processual', 'Criminologia'];
  const scores = [8.4, 6.2, 9.1];
  return (
    <div style={{
      background: 'var(--surface-low)',
      borderRadius: 10,
      overflow: 'hidden',
      border: '1px solid rgba(255,255,255,0.07)',
      padding: 10,
      display: 'flex', flexDirection: 'column', gap: 6,
    }}>
      <div style={{ height: 16, width: '60%', borderRadius: 4, background: 'rgba(255,255,255,0.08)' }} />
      {disciplines.map((d, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ fontSize: 8, color: 'rgba(255,255,255,0.4)', width: 70, fontFamily: 'var(--font-body)', flexShrink: 0 }}>{d}</div>
          <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.05)', overflow: 'hidden' }}>
            <div style={{
              height: '100%', width: `${(scores[i]/10)*100}%`, borderRadius: 3,
              background: scores[i] >= 7 ? '#2D9B5A' : '#E63946',
            }} />
          </div>
          <div style={{ fontSize: 9, color: scores[i] >= 7 ? '#2D9B5A' : '#E63946', width: 24, textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{scores[i]}</div>
        </div>
      ))}
      <div style={{
        position: 'absolute', inset: -2,
        borderRadius: 12,
        border: '2px solid rgba(230,57,70,0.5)',
        pointerEvents: 'none',
        boxShadow: '0 0 16px rgba(230,57,70,0.2)',
      }} />
    </div>
  );
}

// ── Steps definition ────────────────────────────────────────────────────────────

function buildSteps(doctorName: string): Step[] {
  return [
    {
      icon: <Award size={28} color="white" />,
      eyebrow: 'Bem-vindo à Tribuna Virtual',
      title: <><span style={{ color: '#E63946' }}>Doutor {doctorName}</span>,<br />sua preparação começa aqui.</>,
      description: 'Este é o simulador de provas orais para Delegado de Polícia. Em poucos passos você aprenderá a dominar cada recurso disponível.',
      hint: 'Faça este tour rápido para aproveitar ao máximo a plataforma.',
      hintTarget: '',
      visual: (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          height: '100%',
        }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(230,57,70,0.3), rgba(107,127,240,0.2))',
            border: '1px solid rgba(230,57,70,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 40px rgba(230,57,70,0.2)',
          }}>
            <span style={{ fontSize: 36 }}>⚖️</span>
          </div>
        </div>
      ),
    },
    {
      icon: <LayoutDashboard size={28} color="white" />,
      eyebrow: 'Passo 1 de 4',
      title: 'Centro de Comando',
      description: 'O Dashboard é seu quartel-general. Aqui você acompanha sua evolução, nota média, sessões concluídas e as disciplinas que precisam de atenção.',
      hint: 'Clique em "Dashboard" no menu lateral para visualizar seus dados.',
      hintTarget: 'menu lateral → Dashboard',
      visual: (
        <div style={{ position: 'relative', height: '100%', display: 'flex', alignItems: 'center' }}>
          <DashboardPreview />
        </div>
      ),
    },
    {
      icon: <PlayCircle size={28} color="white" />,
      eyebrow: 'Passo 2 de 4',
      title: 'Iniciar uma Simulação',
      description: 'Clique em "Nova Sessão" para configurar seu treino. Escolha a disciplina, o nível de dificuldade e o número de questões. A IA então assume o papel da banca.',
      hint: 'Clique em "Nova Sessão" no menu lateral para começar.',
      hintTarget: 'menu lateral → Nova Sessão',
      visual: (
        <div style={{ position: 'relative', height: '100%', display: 'flex', alignItems: 'center' }}>
          <SidebarPreview />
        </div>
      ),
    },
    {
      icon: <Mic size={28} color="white" />,
      eyebrow: 'Passo 3 de 4',
      title: 'Responda em Voz Alta',
      description: 'Durante a sessão, a banca virtual fará perguntas por áudio. Pressione o botão do microfone, responda oralmente e a IA avaliará sua resposta em tempo real.',
      hint: 'O botão do microfone fica centralizado na tela da sessão.',
      hintTarget: 'tela de Sessão → botão Microfone',
      visual: (
        <div style={{ position: 'relative', height: '100%', display: 'flex', alignItems: 'center' }}>
          <MicPreview />
        </div>
      ),
    },
    {
      icon: <FileText size={28} color="white" />,
      eyebrow: 'Passo 4 de 4',
      title: 'Analise seu Desempenho',
      description: 'Ao final de cada sessão, um relatório completo é gerado com nota por disciplina, pontos fortes, lacunas e sugestões de estudo personalizadas.',
      hint: 'Clique em "Histórico" ou acesse via Dashboard para ver seus relatórios.',
      hintTarget: 'menu lateral → Histórico',
      visual: (
        <div style={{ position: 'relative', height: '100%', display: 'flex', alignItems: 'center' }}>
          <ReportPreview />
        </div>
      ),
    },
  ];
}

// ── Dot indicator ──────────────────────────────────────────────────────────────

function Dots({ total, current }: { total: number; current: number }) {
  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      {Array.from({ length: total }).map((_, i) => (
        <motion.div
          key={i}
          animate={{
            width: i === current ? 20 : 6,
            background: i === current ? '#E63946' : 'rgba(255,255,255,0.15)',
          }}
          transition={{ duration: 0.25, ease: 'easeInOut' }}
          style={{ height: 6, borderRadius: 3 }}
        />
      ))}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

const SLIDE = {
  enter: (dir: number) => ({ x: dir * 48, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir * -48, opacity: 0 }),
};

export function OnboardingGuide() {
  const { isOnboardingOpen, completeOnboarding, skipOnboarding } = useOnboarding();
  const auth = useContext(AuthContext);
  const user = auth?.user ?? null;

  const firstName = user?.user_metadata?.full_name?.split(' ')[0]
    ?? user?.email?.split('@')[0]
    ?? 'Candidato';

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);

  const steps = buildSteps(firstName);
  const total = steps.length;
  const isLast = step === total - 1;
  const isFirst = step === 0;

  function goNext() {
    if (isLast) { completeOnboarding(); return; }
    setDirection(1);
    setStep(s => s + 1);
  }

  function goPrev() {
    if (isFirst) return;
    setDirection(-1);
    setStep(s => s - 1);
  }

  const current = steps[step];

  return (
    <AnimatePresence>
      {isOnboardingOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={skipOnboarding}
            style={{
              position: 'fixed', inset: 0, zIndex: 1000,
              background: 'rgba(0,0,0,0.78)',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
            }}
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            style={{
              position: 'fixed', inset: 0, zIndex: 1001,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              padding: '24px 16px',
              pointerEvents: 'none',
            }}
          >
            <div style={{
              width: '100%', maxWidth: 620,
              background: 'linear-gradient(160deg, #16181B 0%, #111316 100%)',
              borderRadius: 20,
              border: '1px solid rgba(255,255,255,0.08)',
              boxShadow: '0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(230,57,70,0.08), inset 0 1px 0 rgba(255,255,255,0.06)',
              overflow: 'hidden',
              pointerEvents: 'all',
              position: 'relative',
            }}>

              {/* Top gradient strip */}
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, height: 2,
                background: 'linear-gradient(90deg, transparent, #E63946 30%, #6B7FF0 70%, transparent)',
              }} />

              {/* Ambient glow behind icon */}
              <div style={{
                position: 'absolute', top: -40, right: -40,
                width: 220, height: 220, borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(230,57,70,0.12) 0%, transparent 70%)',
                pointerEvents: 'none',
              }} />

              {/* Close button */}
              <button
                onClick={skipOnboarding}
                style={{
                  position: 'absolute', top: 16, right: 16, zIndex: 10,
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 8, width: 32, height: 32,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', color: 'rgba(255,255,255,0.4)',
                  transition: 'color 0.2s, background 0.2s',
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.8)';
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.09)';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.4)';
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.05)';
                }}
              >
                <X size={14} />
              </button>

              {/* Content area */}
              <div style={{ padding: '36px 40px 32px' }}>

                {/* Step slides */}
                <AnimatePresence mode="wait" custom={direction}>
                  <motion.div
                    key={step}
                    custom={direction}
                    variants={SLIDE}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.28, ease: [0.32, 0, 0.18, 1] }}
                  >
                    {/* Icon + eyebrow */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
                      <div style={{
                        width: 52, height: 52, borderRadius: 14, flexShrink: 0,
                        background: 'linear-gradient(135deg, #E63946 0%, #b8202c 100%)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxShadow: '0 8px 24px rgba(230,57,70,0.35)',
                      }}>
                        {current.icon}
                      </div>
                      <div>
                        <div style={{
                          fontSize: 10, fontFamily: 'var(--font-body)',
                          color: '#E63946', letterSpacing: '0.14em',
                          textTransform: 'uppercase', marginBottom: 2,
                          display: 'flex', alignItems: 'center', gap: 5,
                        }}>
                          <Sparkles size={9} />
                          {current.eyebrow}
                        </div>
                        <h2 style={{
                          margin: 0, fontSize: 22, lineHeight: 1.25,
                          fontFamily: 'var(--font-title)',
                          color: 'var(--text-high)',
                          fontWeight: 700,
                        }}>
                          {current.title}
                        </h2>
                      </div>
                    </div>

                    {/* Two-column layout */}
                    <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>

                      {/* Left: text */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{
                          margin: '0 0 20px', fontSize: 14, lineHeight: 1.65,
                          fontFamily: 'var(--font-body)',
                          color: 'var(--text-muted)',
                        }}>
                          {current.description}
                        </p>

                        {/* Hint pill */}
                        {current.hintTarget && (
                          <div style={{
                            display: 'inline-flex', alignItems: 'center', gap: 7,
                            background: 'rgba(230,57,70,0.08)',
                            border: '1px solid rgba(230,57,70,0.18)',
                            borderRadius: 8, padding: '8px 12px',
                          }}>
                            <div style={{
                              width: 6, height: 6, borderRadius: '50%',
                              background: '#E63946',
                              boxShadow: '0 0 6px #E63946',
                              flexShrink: 0,
                            }} />
                            <span style={{
                              fontSize: 12, fontFamily: 'var(--font-body)',
                              color: 'rgba(255,255,255,0.6)',
                            }}>
                              {current.hint}
                            </span>
                          </div>
                        )}

                        {/* Welcome step no hint */}
                        {!current.hintTarget && (
                          <p style={{
                            fontSize: 12, fontFamily: 'var(--font-body)',
                            color: 'var(--text-dim)',
                            fontStyle: 'italic', margin: 0,
                          }}>
                            {current.hint}
                          </p>
                        )}
                      </div>

                      {/* Right: visual */}
                      <div style={{
                        width: 180, height: 120, flexShrink: 0,
                        position: 'relative',
                      }}>
                        {current.visual}
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Footer */}
              <div style={{
                padding: '16px 40px 24px',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                borderTop: '1px solid rgba(255,255,255,0.05)',
              }}>

                {/* Dots */}
                <Dots total={total} current={step} />

                {/* Navigation */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {!isFirst && (
                    <button
                      onClick={goPrev}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 4,
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        borderRadius: 8, padding: '8px 14px',
                        color: 'rgba(255,255,255,0.45)',
                        fontSize: 13, fontFamily: 'var(--font-body)',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                      onMouseEnter={e => {
                        (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.75)';
                        (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.07)';
                      }}
                      onMouseLeave={e => {
                        (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.45)';
                        (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)';
                      }}
                    >
                      <ChevronLeft size={14} />
                      Anterior
                    </button>
                  )}

                  <button
                    onClick={goNext}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      background: isLast
                        ? 'linear-gradient(135deg, #E63946, #c0283a)'
                        : 'linear-gradient(135deg, #E63946, #c0283a)',
                      border: 'none',
                      borderRadius: 8, padding: '8px 20px',
                      color: 'white',
                      fontSize: 13, fontFamily: 'var(--font-body)',
                      fontWeight: 600, letterSpacing: '0.02em',
                      cursor: 'pointer',
                      boxShadow: '0 4px 16px rgba(230,57,70,0.35)',
                      transition: 'box-shadow 0.2s, opacity 0.2s',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 6px 24px rgba(230,57,70,0.5)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 16px rgba(230,57,70,0.35)'; }}
                  >
                    {isLast ? 'Começar agora' : 'Próximo'}
                    {!isLast && <ChevronRight size={14} />}
                    {isLast && <Award size={14} />}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
