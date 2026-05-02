import { Switch, Route } from 'wouter';
import { useLocation } from 'wouter';
import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './hooks/useAuth';
import { AppShell } from './components/layout/AppShell';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Historico from './pages/Historico';
import Perfil from './pages/Perfil';
import SessionNew from './pages/SessionNew';
import Session from './pages/Session';
import Report from './pages/Report';

function ProtectedRoute({ component: Component, shell }: { component: React.ComponentType; shell?: boolean }) {
  const { session, loading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!loading && !session) setLocation('/login');
  }, [loading, session, setLocation]);

  if (loading) {
    return (
      <div className="session-page">
        <div className="grain-overlay" />
        <div className="session-loading">
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  if (!session) return null;

  if (shell) {
    return <AppShell><Component /></AppShell>;
  }

  return <Component />;
}

function Router() {
  const [location] = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
      >
        <Switch>
          <Route path="/login"             component={Login} />
          {/* Pages WITH sidebar */}
          <Route path="/dashboard"          component={() => <ProtectedRoute component={Dashboard}  shell />} />
          <Route path="/historico"          component={() => <ProtectedRoute component={Historico}  shell />} />
          <Route path="/perfil"             component={() => <ProtectedRoute component={Perfil}     shell />} />
          <Route path="/session/new"        component={() => <ProtectedRoute component={SessionNew} shell />} />
          <Route path="/session/:id/report" component={() => <ProtectedRoute component={Report}     shell />} />
          {/* Session in progress — fullscreen, no sidebar */}
          <Route path="/session/:id"        component={() => <ProtectedRoute component={Session}    />} />
          <Route component={Login} />
        </Switch>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  );
}
