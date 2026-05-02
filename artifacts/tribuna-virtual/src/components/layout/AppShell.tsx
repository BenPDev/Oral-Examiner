import { useState, ReactNode } from 'react';
import { AppSidebar } from './AppSidebar';
import { AppTopbar } from './AppTopbar';
import { AmbientBackground } from './AmbientBackground';

const SIDEBAR_KEY = 'tv_sidebar_collapsed';

interface Props {
  children: ReactNode;
}

export function AppShell({ children }: Props) {
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem(SIDEBAR_KEY) === 'true';
  });

  const toggle = () => {
    setCollapsed(prev => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_KEY, String(next));
      return next;
    });
  };

  return (
    <div className="app-shell">
      <AmbientBackground variant="app" />

      <AppSidebar collapsed={collapsed} onToggle={toggle} />

      <div className={`app-content ${collapsed ? 'app-content--collapsed' : ''}`}>
        <AppTopbar />
        <main className="app-main">
          {children}
        </main>
      </div>
    </div>
  );
}
