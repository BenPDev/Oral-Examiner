import { useAuth } from '../../hooks/useAuth';
import { useLocation } from 'wouter';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Painel',
  '/session/new': 'Nova Simulação',
};

export function AppTopbar() {
  const { user, signOut } = useAuth();
  const [location, navigate] = useLocation();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const pageTitle = PAGE_TITLES[location] ?? 'Tribuna Virtual';
  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Candidato';

  return (
    <header className="app-topbar">
      <div className="app-topbar-left">
        <p className="app-topbar-context">Área do candidato</p>
        <h1 className="app-topbar-title">{pageTitle}</h1>
      </div>

      <div className="app-topbar-right">
        <div className="app-topbar-user">
          <p className="app-topbar-name">{displayName}</p>
          <p className="app-topbar-email">{user?.email}</p>
        </div>
        <button className="btn-ghost cursor-pointer app-topbar-signout" onClick={handleSignOut}>
          Sair
        </button>
      </div>
    </header>
  );
}
