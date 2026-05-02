import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import {
  LayoutDashboard,
  Clock,
  User,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Scale,
} from 'lucide-react';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Painel',       path: '/dashboard',  icon: LayoutDashboard },
  { key: 'historico', label: 'Histórico',    path: '/historico',  icon: Clock },
  { key: 'perfil',    label: 'Perfil',       path: '/perfil',     icon: User },
];

const CTA_ITEM = { label: 'Nova Simulação', path: '/session/new', icon: Mic };

interface Props {
  collapsed: boolean;
  onToggle: () => void;
}

function NavContent({ collapsed, onItemClick }: { collapsed: boolean; onItemClick?: () => void }) {
  const [location] = useLocation();

  return (
    <div className={`sidebar-panel ${collapsed ? 'sidebar-panel--collapsed' : ''}`}>
      {/* Brand */}
      <div className="sidebar-header">
        {collapsed ? (
          <Scale size={18} className="sidebar-brand-icon-only" />
        ) : (
          <div className="sidebar-brand">
            <Scale size={16} className="sidebar-brand-icon" />
            <div>
              <p className="sidebar-brand-title">Tribuna Virtual</p>
              <p className="sidebar-brand-sub">Delegado de Polícia</p>
            </div>
          </div>
        )}
      </div>

      {/* Nav items */}
      <nav className="sidebar-nav">
        {NAV_ITEMS.map(({ key, label, path, icon: Icon }) => {
          const isActive = location === path;
          return (
            <Link
              key={key}
              href={path}
              onClick={onItemClick}
              className={`sidebar-nav-item ${isActive ? 'sidebar-nav-item--active' : ''} ${collapsed ? 'sidebar-nav-item--collapsed' : ''}`}
            >
              <Icon size={17} className="sidebar-nav-icon" />
              {!collapsed && <span className="sidebar-nav-label">{label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* CTA button at bottom */}
      <div className="sidebar-cta">
        <Link
          href={CTA_ITEM.path}
          onClick={onItemClick}
          className={`sidebar-cta-btn ${collapsed ? 'sidebar-cta-btn--collapsed' : ''}`}
        >
          <Mic size={16} />
          {!collapsed && <span>Nova Simulação</span>}
        </Link>
      </div>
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
        style={{ left: collapsed ? 'calc(var(--sidebar-w-collapsed) - 14px)' : 'calc(var(--sidebar-w) - 14px)' }}
        onClick={onToggle}
        title={collapsed ? 'Expandir' : 'Recolher'}
      >
        {collapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
      </button>

      {/* Desktop sidebar */}
      <aside className={`app-sidebar ${collapsed ? 'app-sidebar--collapsed' : ''}`}>
        <NavContent collapsed={collapsed} />
      </aside>

      {/* Mobile hamburger */}
      <button className="sidebar-mobile-btn" onClick={() => setMobileOpen(true)}>
        <Menu size={18} />
      </button>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="sidebar-mobile-overlay" onClick={() => setMobileOpen(false)}>
          <div className="sidebar-mobile-drawer" onClick={e => e.stopPropagation()}>
            <button className="sidebar-mobile-close" onClick={() => setMobileOpen(false)}>
              <X size={15} />
            </button>
            <NavContent collapsed={false} onItemClick={() => setMobileOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
