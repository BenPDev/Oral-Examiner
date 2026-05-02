import { useState } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../hooks/useAuth';

const SUBJECTS = [
  { id: 'direito-penal', label: 'Direito Penal', icon: '§', desc: 'CP, crimes em espécie, teoria do crime' },
  { id: 'processo-penal', label: 'Processo Penal', icon: '⚖', desc: 'CPP, prisões, provas, recursos' },
  { id: 'direito-constitucional', label: 'Direito Constitucional', icon: '📜', desc: 'CF/88, direitos fundamentais, controle de constitucionalidade' },
  { id: 'legislacao-especial', label: 'Legislação Especial', icon: '⚡', desc: 'Lei de Drogas, ECA, Estatuto do Desarmamento' },
  { id: 'direito-administrativo', label: 'Direito Administrativo', icon: '🏛', desc: 'Atos administrativos, licitação, servidores' },
  { id: 'criminologia', label: 'Criminologia', icon: '🔍', desc: 'Teorias do crime, vitimologia, prevenção' },
];

const DIFFICULTIES = [
  { id: 'Padrão', label: 'Padrão', desc: 'Questões de nível médio, conceitos fundamentais', color: '#2D9B5A' },
  { id: 'Difícil', label: 'Difícil', desc: 'Casos complexos, jurisprudência avançada', color: '#F4A261' },
  { id: 'Banca Real', label: 'Banca Real', desc: 'Simulação fiel de bancas examinadoras reais', color: '#E63946' },
];

const QUESTION_COUNTS = [3, 4, 5, 6, 8, 10];

export default function SessionNew() {
  const { session } = useAuth();
  const [, navigate] = useLocation();
  const [subject, setSubject] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [questionsCount, setQuestionsCount] = useState(4);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canStart = subject && difficulty;

  const handleStart = async () => {
    if (!canStart || !session) return;
    setError(null);
    setLoading(true);
    try {
      const subjectLabel = SUBJECTS.find(s => s.id === subject)?.label || subject;
      const res = await fetch('/api/session-start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ subject: subjectLabel, difficulty, questionsCount }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Erro ao iniciar sessão');
      }
      const data = await res.json();
      // Use sessionStorage — wouter.navigate() overwrites history.state
      sessionStorage.setItem(
        `tv-questions-${data.session_id}`,
        JSON.stringify(data.questions)
      );
      navigate(`/session/${data.session_id}`);
    } catch (err: any) {
      setError(err.message || 'Erro ao iniciar simulação');
      setLoading(false);
    }
  };

  return (
    <div className="session-new-page">
      <div className="grain-overlay" />
      <AnimatePresence>
        {loading && (
          <motion.div
            className="loading-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="loading-content">
              <div className="loading-spinner" />
              <p className="loading-text-main">O Oracle Jurídico está preparando sua banca...</p>
              <p className="loading-text-sub">Gerando questões personalizadas</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="session-new-header">
        <button className="btn-back cursor-pointer" onClick={() => navigate('/dashboard')}>
          ← Dashboard
        </button>
        <h1 className="session-new-title">Nova Simulação</h1>
        <p className="session-new-subtitle">Configure sua prova oral</p>
      </div>

      <div className="session-new-content">
        <section className="config-section">
          <h2 className="config-title">
            <span className="config-number">01</span>
            Área do Direito
          </h2>
          <div className="subjects-grid">
            {SUBJECTS.map(s => (
              <motion.button
                key={s.id}
                className={`subject-card cursor-pointer ${subject === s.id ? 'active' : ''}`}
                onClick={() => setSubject(s.id)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                <span className="subject-icon">{s.icon}</span>
                <span className="subject-label">{s.label}</span>
                <span className="subject-desc">{s.desc}</span>
              </motion.button>
            ))}
          </div>
        </section>

        <section className="config-section">
          <h2 className="config-title">
            <span className="config-number">02</span>
            Nível de Dificuldade
          </h2>
          <div className="difficulties-grid">
            {DIFFICULTIES.map(d => (
              <motion.button
                key={d.id}
                className={`difficulty-card cursor-pointer ${difficulty === d.id ? 'active' : ''}`}
                onClick={() => setDifficulty(d.id)}
                style={{ '--diff-color': d.color } as React.CSSProperties}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                <span className="diff-label">{d.label}</span>
                <span className="diff-desc">{d.desc}</span>
              </motion.button>
            ))}
          </div>
        </section>

        <section className="config-section">
          <h2 className="config-title">
            <span className="config-number">03</span>
            Número de Questões
          </h2>
          <div className="count-grid">
            {QUESTION_COUNTS.map(n => (
              <motion.button
                key={n}
                className={`count-btn cursor-pointer ${questionsCount === n ? 'active' : ''}`}
                onClick={() => setQuestionsCount(n)}
                whileTap={{ scale: 0.95 }}
              >
                {n}
              </motion.button>
            ))}
          </div>
        </section>

        {error && (
          <motion.div className="form-error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {error}
          </motion.div>
        )}

        <motion.button
          className={`btn-start-exam cursor-pointer ${!canStart ? 'disabled' : ''}`}
          onClick={handleStart}
          disabled={!canStart || loading}
          whileHover={canStart ? { scale: 1.02 } : {}}
          whileTap={canStart ? { scale: 0.98 } : {}}
        >
          Iniciar Simulação
        </motion.button>
      </div>
    </div>
  );
}
