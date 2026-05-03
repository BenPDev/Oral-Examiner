import { Switch, Route } from 'wouter';
import { useLocation } from 'wouter';
import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './contexts/AuthContext';
import { OnboardingProvider } from './contexts/OnboardingContext';
import { OnboardingGuide } from './components/onboarding/OnboardingGuide';
import { useAuth } from './hooks/useAuth';
import { AppShell } from './components/layout/AppShell';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Historico from './pages/Historico';
import Perfil from './pages/Perfil';
import SessionNew from './pages/SessionNew';
import Session from './pages/Session';
import Report from './pages/Report';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
});

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit:    { opacity: 0, y: -8 },
};

const pageTransition = { duration: 0.22, ease: [0.16, 1, 0.3, 1] as number[] };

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
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={pageTransition}
        style={{ minHeight: '100%' }}
      >
        <Switch>
          <Route path="/login"             component={Login} />
          <Route path="/dashboard"          component={() => <ProtectedRoute component={Dashboard}  shell />} />
          <Route path="/historico"          component={() => <ProtectedRoute component={Historico}  shell />} />
          <Route path="/perfil"             component={() => <ProtectedRoute component={Perfil}     shell />} />
          <Route path="/session/new"        component={() => <ProtectedRoute component={SessionNew} shell />} />
          <Route path="/session/:id/report" component={() => <ProtectedRoute component={Report}     shell />} />
          <Route path="/session/:id"        component={() => <ProtectedRoute component={Session}    />} />
          <Route component={Login} />
        </Switch>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <OnboardingProvider>
          <Router />
          <OnboardingGuide />
        </OnboardingProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
