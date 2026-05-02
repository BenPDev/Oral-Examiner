import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import {
  LayoutDashboard,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Scale,
} from 'lucide-react';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Painel', path: '/dashboard', icon: LayoutDashboard },
  { key: 'new',       label: 'Nova Simulação', path: '/session/new', icon: Mic },
];

interface Props {
  collapsed: boolean;
  onToggle: () => void;
}

function NavContent({ collapsed, onItemClick }: { collapsed: boolean; onItemClick?: () => void }) {
  const [location] = useLocation();

  return (
    <div className={`sidebar-panel ${collapsed ? 'sidebar-panel--collapsed' : ''}`}>
      <div className="sidebar-header">
        {!collapsed && (
          <div className="sidebar-brand">
            <Scale size={16} className="sidebar-brand-icon" />
            <div>
              <p className="sidebar-brand-title">Tribuna Virtual</p>
              <p className="sidebar-brand-sub">Delegado de Polícia</p>
            </div>
          </div>
        )}
        {collapsed && <Scale size={18} className="sidebar-brand-icon-only" />}
      </div>

      <nav className="sidebar-nav">
        {NAV_ITEMS.map(({ key, label, path, icon: Icon }) => {
          const isActive = location === path || (path !== '/' && location.startsWith(path) && path === '/dashboard');
          return (
            <Link
              key={key}
              href={path}
              onClick={onItemClick}
              className={`sidebar-nav-item ${isActive ? 'sidebar-nav-item--active' : ''} ${collapsed ? 'sidebar-nav-item--collapsed' : ''}`}
            >
              <Icon size={18} className="sidebar-nav-icon" />
              {!collapsed && <span className="sidebar-nav-label">{label}</span>}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function AppSidebar({ collapsed, onToggle }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Desktop toggle button */}
      <button
        className="sidebar-toggle-btn"
        onClick={onToggle}
        title={collapsed ? 'Expandir menu' : 'Recolher menu'}
      >
        {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
      </button>

      {/* Desktop sidebar */}
      <aside className={`app-sidebar ${collapsed ? 'app-sidebar--collapsed' : ''}`}>
        <NavContent collapsed={collapsed} />
      </aside>

      {/* Mobile hamburger */}
      <button
        className="sidebar-mobile-btn"
        onClick={() => setMobileOpen(true)}
      >
        <Menu size={18} />
      </button>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="sidebar-mobile-overlay" onClick={() => setMobileOpen(false)}>
          <div className="sidebar-mobile-drawer" onClick={e => e.stopPropagation()}>
            <button className="sidebar-mobile-close" onClick={() => setMobileOpen(false)}>
              <X size={16} />
            </button>
            <NavContent collapsed={false} onItemClick={() => setMobileOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
