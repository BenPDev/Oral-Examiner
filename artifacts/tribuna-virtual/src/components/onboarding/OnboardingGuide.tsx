import { useOnboarding } from '../../contexts/OnboardingContext';

/**
 * OnboardingGuide
 *
 * Componente placeholder — a lógica de exibição e os passos do guia
 * serão implementados aqui. O contexto OnboardingContext já controla:
 *
 *   - isFirstTime       → true se for o primeiro acesso do usuário
 *   - isOnboardingOpen  → true quando o guia deve ser exibido
 *   - completeOnboarding() → marca como concluído e fecha
 *   - skipOnboarding()     → pula e marca como concluído
 *   - openOnboarding()     → abre manualmente (ex: botão "Tour" no Perfil)
 *
 * Para ativar o guia, implemente o JSX aqui e use as funções acima
 * para navegar entre os passos e fechar no final.
 */
export function OnboardingGuide() {
  const { isOnboardingOpen } = useOnboarding();

  if (!isOnboardingOpen) return null;

  // TODO: implementar os passos do guia aqui
  return null;
}
