import { useState } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { LoginTransition } from '../components/auth/LoginTransition';
import { AmbientBackground } from '../components/layout/AmbientBackground';

export default function Login() {
  const { signIn, signUp } = useAuth();
  const [, navigate] = useLocation();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showTransition, setShowTransition] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const { error } = await signIn(email, password);
        if (error) { setError(error); return; }
        setShowTransition(true);
      } else {
        const { error } = await signUp(email, password, fullName);
        if (error) { setError(error); return; }
        setError('Conta criada! Verifique seu email para confirmar.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-v2">
      <LoginTransition active={showTransition} onComplete={() => navigate('/dashboard')} />
      <AmbientBackground variant="login" />

      <div className="login-split-wrap">
        <motion.div
          className="login-split-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        >
          {/* Left — form */}
          <div className="login-split-left">
            <div className="login-split-header">
              <div className="login-split-badge">⚖</div>
              <h1 className="login-split-title">TRIBUNA VIRTUAL</h1>
              <p className="login-split-subtitle">
                Simulador de Prova Oral para Delegado de Polícia
              </p>
            </div>

            <div className="mode-tabs">
              <button
                className={`mode-tab cursor-pointer ${mode === 'login' ? 'active' : ''}`}
                onClick={() => { setMode('login'); setError(null); }}
              >
                Entrar
              </button>
              <button
                className={`mode-tab cursor-pointer ${mode === 'signup' ? 'active' : ''}`}
                onClick={() => { setMode('signup'); setError(null); }}
              >
                Criar Conta
              </button>
            </div>

            <form onSubmit={handleSubmit} className="login-form">
              <AnimatePresence mode="wait">
                {mode === 'signup' && (
                  <motion.div
                    key="fullname"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="form-group">
                      <label className="form-label">Nome Completo</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Dr. João Silva"
                        value={fullName}
                        onChange={e => setFullName(e.target.value)}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Senha</label>
                <div className="form-input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="form-input form-input--padded-right"
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    className="form-input-eye cursor-pointer"
                    onClick={() => setShowPassword(p => !p)}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error && (
                <motion.div
                  className="form-error"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {error}
                </motion.div>
              )}

              <button
                type="submit"
                className="btn-login-submit cursor-pointer"
                disabled={loading}
              >
                {loading ? 'Aguarde...' : mode === 'login' ? 'Entrar na Tribuna' : 'Criar Conta'}
                {!loading && <ArrowRight size={15} />}
              </button>
            </form>
          </div>

          {/* Right — branding panel */}
          <div className="login-split-right">
            <div className="login-split-right-top">
              <p className="login-split-eyebrow">Preparação estratégica</p>
              <h2 className="login-split-headline">
                Treine como se estivesse diante da banca.
              </h2>
            </div>

            <div className="login-split-right-bottom">
              <div className="login-feature-card">
                <p className="login-feature-text">
                  Simulações por tema, tempo de resposta, gravação de áudio, arguição cruzada e histórico de evolução.
                </p>
              </div>

              <div className="login-feature-grid">
                <div className="login-feature-tile">
                  <p className="login-feature-tile-label">Módulos</p>
                  <p className="login-feature-tile-value">Direito Penal</p>
                </div>
                <div className="login-feature-tile">
                  <p className="login-feature-tile-label">Modo</p>
                  <p className="login-feature-tile-value">Arguição oral</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
