import { useAuth } from '../../hooks/useAuth';
import { useLocation } from 'wouter';

function getPageTitle(location: string): string {
  if (location === '/dashboard') return 'Painel';
  if (location === '/historico') return 'Histórico';
  if (location === '/perfil') return 'Perfil';
  if (location === '/session/new') return 'Nova Simulação';
  if (location.startsWith('/session/') && location.endsWith('/report')) return 'Relatório';
  return 'Tribuna Virtual';
}

export function AppTopbar() {
  const { user } = useAuth();
  const [location] = useLocation();

  const pageTitle = getPageTitle(location);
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
      </div>
    </header>
  );
}
