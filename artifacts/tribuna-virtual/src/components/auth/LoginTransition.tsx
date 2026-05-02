import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const MESSAGES = [
  'Validando credenciais...',
  'Preparando ambiente de prova...',
  'Carregando seu painel...',
];

interface Props {
  active: boolean;
  onComplete: () => void;
}

export function LoginTransition({ active, onComplete }: Props) {
  const [progress, setProgress] = useState(0);
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    if (!active) return;

    const t1 = setTimeout(() => setProgress(35), 180);
    const t2 = setTimeout(() => setProgress(68), 520);
    const t3 = setTimeout(() => setProgress(92), 950);
    const t4 = setTimeout(() => {
      setProgress(100);
      setTimeout(onComplete, 260);
    }, 1480);

    const ticker = setInterval(() => {
      setMsgIndex(prev => (prev + 1) % MESSAGES.length);
    }, 560);

    return () => {
      clearTimeout(t1); clearTimeout(t2);
      clearTimeout(t3); clearTimeout(t4);
      clearInterval(ticker);
    };
  }, [active, onComplete]);

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          className="login-transition-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
        >
          <div className="login-transition-inner">
            <div className="login-transition-badge">
              <span className="login-transition-icon">⚖</span>
            </div>

            <div className="login-transition-bar-wrap">
              <div className="login-transition-track">
                <motion.div
                  className="login-transition-fill"
                  animate={{ width: `${progress}%` }}
                  transition={{ ease: 'easeOut', duration: 0.35 }}
                />
              </div>
              <div className="login-transition-footer">
                <span className="login-transition-msg">{MESSAGES[msgIndex]}</span>
                <span className="login-transition-pct">{progress}%</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
