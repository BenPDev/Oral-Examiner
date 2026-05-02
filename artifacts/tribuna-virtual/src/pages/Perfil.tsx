import { useState } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'wouter';
import { useAuth } from '../hooks/useAuth';
import { User, Mail, Shield, LogOut } from 'lucide-react';

export default function Perfil() {
  const { user, signOut } = useAuth();
  const [, navigate] = useLocation();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    navigate('/login');
  };

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Candidato';
  const createdAt = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
    : '—';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="dashboard-welcome">
        <h2 className="dashboard-title">Perfil</h2>
        <p className="dashboard-subtitle">Informações da sua conta.</p>
      </div>

      <div className="perfil-card">
        <div className="perfil-avatar">
          <User size={32} strokeWidth={1.5} />
        </div>
        <div className="perfil-info">
          <p className="perfil-name">{displayName}</p>
          <p className="perfil-role">Candidato — Delegado de Polícia</p>
        </div>
      </div>

      <div className="perfil-section">
        <h3 className="perfil-section-title">Conta</h3>
        <div className="perfil-fields">
          <div className="perfil-field">
            <span className="perfil-field-icon"><Mail size={15} /></span>
            <div>
              <p className="perfil-field-label">Email</p>
              <p className="perfil-field-value">{user?.email || '—'}</p>
            </div>
          </div>
          <div className="perfil-field">
            <span className="perfil-field-icon"><Shield size={15} /></span>
            <div>
              <p className="perfil-field-label">Membro desde</p>
              <p className="perfil-field-value">{createdAt}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="perfil-section">
        <h3 className="perfil-section-title">Sessão</h3>
        <button
          className="btn-danger cursor-pointer"
          onClick={handleSignOut}
          disabled={signingOut}
        >
          <LogOut size={15} />
          {signingOut ? 'Saindo...' : 'Encerrar sessão'}
        </button>
      </div>
    </motion.div>
  );
}
