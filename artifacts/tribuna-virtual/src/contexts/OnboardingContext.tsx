import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { AuthContext } from './AuthContext';

interface OnboardingContextType {
  isFirstTime: boolean;
  isOnboardingOpen: boolean;
  openOnboarding: () => void;
  completeOnboarding: () => void;
  skipOnboarding: () => void;
}

const OnboardingContext = createContext<OnboardingContextType | null>(null);

function storageKey(userId: string) {
  return `tv-onboarding-done-${userId}`;
}

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const auth = useContext(AuthContext);
  const user = auth?.user ?? null;
  const [isFirstTime, setIsFirstTime] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const done = localStorage.getItem(storageKey(user.id));
    if (!done) {
      setIsFirstTime(true);
      setIsOnboardingOpen(true);
    }
  }, [user]);

  const completeOnboarding = useCallback(() => {
    if (!user) return;
    localStorage.setItem(storageKey(user.id), '1');
    setIsFirstTime(false);
    setIsOnboardingOpen(false);
  }, [user]);

  const skipOnboarding = useCallback(() => {
    if (!user) return;
    localStorage.setItem(storageKey(user.id), '1');
    setIsFirstTime(false);
    setIsOnboardingOpen(false);
  }, [user]);

  const openOnboarding = useCallback(() => {
    setIsOnboardingOpen(true);
  }, []);

  return (
    <OnboardingContext.Provider value={{ isFirstTime, isOnboardingOpen, openOnboarding, completeOnboarding, skipOnboarding }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error('useOnboarding must be used inside OnboardingProvider');
  return ctx;
}
