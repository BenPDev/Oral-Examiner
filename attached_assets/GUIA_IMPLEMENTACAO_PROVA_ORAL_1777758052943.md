# Guia de Implementação: Sidebar, Login e Loader para Aplicação de Simulação de Prova Oral

## Objetivo

Este documento foi escrito para um cenário específico:

- você tem uma aplicação nova de simulação de prova oral para Delegado de Polícia;
- você quer aproveitar a ideia visual e estrutural de outra aplicação;
- a aplicação nova não tem acesso ao código da aplicação original;
- portanto, a solução precisa ser reconstruída do zero, com arquitetura limpa e código novo.

O foco aqui é entregar uma base técnica clara, direta e reaproveitável para implementar:

- `sidebar` da área autenticada;
- tela de `login`;
- animação de carregamento e transição de entrada;
- estrutura mínima de rotas e layout;
- adaptação do conteúdo para o contexto de prova oral.

O documento usa `React + TypeScript + Tailwind CSS + React Router + framer-motion` como referência. Se sua outra aplicação usa isso, você pode aplicar quase integralmente. Se usa outro stack, adapte a estrutura e preserve a lógica.

---

## Escopo recomendado da nova aplicação

Para uma aplicação de simulação de prova oral para Delegados, a estrutura ideal da área logada deve ter:

- `Dashboard`
- `Simulações`
- `Treinos por matéria`
- `Banco de perguntas`
- `Histórico`
- `Desempenho`
- `Configurações`

Esse menu funciona muito bem em sidebar porque:

- o produto é orientado por navegação contínua;
- o usuário precisa alternar entre treino, histórico e análise;
- o fluxo é mais parecido com plataforma educacional do que com landing page.

---

## Arquitetura mínima recomendada

Crie esta estrutura na aplicação nova:

```txt
src/
  app/
    AppRouter.tsx
  components/
    auth/
      LoginForm.tsx
      LoginTransition.tsx
    layout/
      AppShell.tsx
      AppSidebar.tsx
      AppTopbar.tsx
    ui/
      LogoLoader.tsx
      button.tsx
      input.tsx
  config/
    sidebar-items.ts
  contexts/
    AuthContext.tsx
  pages/
    LoginPage.tsx
    DashboardPage.tsx
    SimulationsPage.tsx
    QuestionsPage.tsx
    HistoryPage.tsx
    PerformancePage.tsx
    SettingsPage.tsx
  styles/
    theme.css
```

---

## O que deve ser implementado primeiro

Ordem correta:

1. tokens visuais e classes globais;
2. `LogoLoader`;
3. `LoginTransition`;
4. `LoginPage`;
5. `AppSidebar`;
6. `AppShell`;
7. rotas protegidas;
8. integração com autenticação real.

Se você inverter essa ordem, vai misturar regra de negócio com UI cedo demais.

---

## 1. Tema visual global

Crie um arquivo `src/styles/theme.css`.

Esse arquivo define:

- cores da plataforma;
- cores do sidebar;
- efeito glass;
- animações básicas;
- identidade visual voltada para ambiente técnico/jurídico.

### Código

```css
:root {
  --background: 222 28% 8%;
  --foreground: 210 20% 96%;

  --card: 222 24% 12%;
  --card-foreground: 210 20% 96%;

  --popover: 222 24% 12%;
  --popover-foreground: 210 20% 96%;

  --primary: 202 84% 52%;
  --primary-foreground: 210 40% 98%;
  --primary-glow: 196 90% 62%;

  --muted: 220 16% 18%;
  --muted-foreground: 215 14% 72%;

  --border: 220 16% 20%;
  --input: 220 16% 16%;
  --ring: 202 84% 52%;

  --sidebar-background: 222 32% 7%;
  --sidebar-foreground: 210 16% 88%;
  --sidebar-accent: 220 18% 14%;
  --sidebar-accent-foreground: 210 20% 96%;
  --sidebar-border: 220 16% 18%;
  --sidebar-muted: 215 12% 62%;

  --success: 150 70% 45%;
  --warning: 38 92% 54%;
  --destructive: 0 72% 54%;

  --radius: 0.75rem;
}

body {
  background:
    radial-gradient(circle at top right, rgba(56, 189, 248, 0.10), transparent 30%),
    radial-gradient(circle at bottom left, rgba(255, 255, 255, 0.04), transparent 25%),
    hsl(var(--background));
  color: hsl(var(--foreground));
}

.sidebar-glass {
  background: hsl(var(--sidebar-background) / 0.78);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border-right: 1px solid hsl(var(--sidebar-border) / 0.9);
}

.glass-surface {
  background: hsl(var(--popover) / 0.52);
  backdrop-filter: blur(28px);
  -webkit-backdrop-filter: blur(28px);
  border: 1px solid hsl(0 0% 100% / 0.07);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.22);
}

.platform-noise {
  position: fixed;
  inset: 0;
  pointer-events: none;
  opacity: 0.08;
  background-image:
    radial-gradient(rgba(255,255,255,0.05) 0.7px, transparent 0.7px);
  background-size: 14px 14px;
}

@keyframes page-fade-up {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.page-enter {
  animation: page-fade-up 0.35s ease-out;
}
```

### O que isso resolve

- cria um padrão visual consistente;
- evita sidebar “chapado” e sem profundidade;
- entrega uma estética séria, técnica e premium;
- combina melhor com um produto voltado a carreira policial/jurídica.

---

## 2. Configuração do menu lateral

Crie `src/config/sidebar-items.ts`.

Não comece com menu dinâmico por API. Comece estático.

### Código

```ts
import {
  BarChart3,
  BookOpen,
  ClipboardList,
  LayoutDashboard,
  Mic,
  Settings,
} from "lucide-react";

export type SidebarItem = {
  key: string;
  label: string;
  path: string;
  icon: any;
};

export const sidebarItems: SidebarItem[] = [
  {
    key: "dashboard",
    label: "Painel",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    key: "simulations",
    label: "Simulações",
    path: "/simulacoes",
    icon: Mic,
  },
  {
    key: "subjects",
    label: "Matérias",
    path: "/materias",
    icon: BookOpen,
  },
  {
    key: "questions",
    label: "Perguntas",
    path: "/perguntas",
    icon: ClipboardList,
  },
  {
    key: "performance",
    label: "Desempenho",
    path: "/desempenho",
    icon: BarChart3,
  },
  {
    key: "settings",
    label: "Configurações",
    path: "/configuracoes",
    icon: Settings,
  },
];
```

### Decisão técnica correta

Use configuração estática até que exista uma necessidade real de:

- menu por perfil;
- bloqueio por assinatura;
- personalização por plano;
- feature flags.

---

## 3. Loader de marca

Crie `src/components/ui/LogoLoader.tsx`.

Esse componente serve para:

- carregamento pontual;
- autenticação;
- pré-carregamento de dashboard;
- fallback visual refinado.

### Código

```tsx
type LogoLoaderProps = {
  size?: number;
  label?: string;
};

export function LogoLoader({
  size = 56,
  label = "Carregando",
}: LogoLoaderProps) {
  return (
    <div
      className="inline-flex flex-col items-center justify-center gap-3"
      role="status"
      aria-label={label}
    >
      <svg
        viewBox="0 0 80 80"
        width={size}
        height={size}
        className="logo-loader"
      >
        <circle
          cx="40"
          cy="40"
          r="28"
          className="loader-ring"
        />
        <path
          d="M28 48 L28 32 L45 32 C51 32 55 35 55 40 C55 45 51 48 45 48 Z"
          className="loader-shape"
        />
        <path
          d="M30 50 L50 50"
          className="loader-line"
        />
      </svg>
      <span className="text-sm text-white/55">{label}</span>
    </div>
  );
}
```

Adicione ao `theme.css`:

```css
.logo-loader {
  --loader-color: hsl(var(--primary));
}

.loader-ring {
  fill: transparent;
  stroke: hsl(var(--foreground) / 0.10);
  stroke-width: 6;
}

.loader-shape {
  fill: hsl(var(--primary));
  opacity: 0.9;
  animation: loader-pulse 1.2s ease-in-out infinite;
}

.loader-line {
  stroke: hsl(var(--primary-glow));
  stroke-width: 3;
  stroke-linecap: round;
  stroke-dasharray: 20;
  stroke-dashoffset: 20;
  animation: loader-dash 1.4s linear infinite;
}

@keyframes loader-pulse {
  0%, 100% {
    opacity: 0.65;
    transform: scale(0.98);
  }
  50% {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes loader-dash {
  to {
    stroke-dashoffset: 0;
  }
}
```

### Adaptação para seu produto

Se quiser reforçar a temática de prova oral, troque o ícone interno por algo visualmente relacionado a:

- microfone;
- brasão;
- coluna de tribunal;
- monograma da sua marca.

Não use elementos caricatos. A identidade precisa continuar institucional.

---

## 4. Transição pós-login

Crie `src/components/auth/LoginTransition.tsx`.

Essa transição aparece após o login, antes de entrar no dashboard.

Ela melhora a percepção do sistema porque:

- evita salto seco de tela;
- comunica inicialização do ambiente;
- cria sensação de produto maduro.

### Código

```tsx
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

type LoginTransitionProps = {
  active: boolean;
  onComplete: () => void;
};

const messages = [
  "Validando credenciais...",
  "Preparando ambiente de prova...",
  "Carregando seu painel...",
];

export function LoginTransition({
  active,
  onComplete,
}: LoginTransitionProps) {
  const [progress, setProgress] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    if (!active) return;

    const a = setTimeout(() => setProgress(35), 180);
    const b = setTimeout(() => setProgress(68), 500);
    const c = setTimeout(() => setProgress(92), 900);
    const d = setTimeout(() => {
      setProgress(100);
      setTimeout(onComplete, 250);
    }, 1450);

    const msgTimer = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % messages.length);
    }, 550);

    return () => {
      clearTimeout(a);
      clearTimeout(b);
      clearTimeout(c);
      clearTimeout(d);
      clearInterval(msgTimer);
    };
  }, [active, onComplete]);

  if (!active) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[200] flex items-center justify-center bg-[hsl(var(--background))]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <div className="flex w-full max-w-sm flex-col items-center gap-6">
          <div className="h-16 w-16 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center">
            <div className="h-8 w-8 rounded-full bg-[hsl(var(--primary))] shadow-[0_0_30px_rgba(56,189,248,0.45)]" />
          </div>

          <div className="w-full space-y-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <motion.div
                className="h-full rounded-full bg-[linear-gradient(90deg,hsl(var(--primary)),hsl(var(--primary-glow)))]"
                animate={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-white/50">
              <span>{messages[messageIndex]}</span>
              <span>{progress}%</span>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
```

### Decisão importante

Mesmo sem prefetch real, essa transição já funciona bem.

Se depois você quiser sofisticar:

- conecte `onComplete` ao carregamento inicial da home;
- só avance quando perfil, permissões e dados iniciais estiverem prontos.

---

## 5. Contexto de autenticação

Crie `src/contexts/AuthContext.tsx`.

Esse contexto precisa ser simples no início.

### Código

```tsx
import {
  createContext,
  useContext,
  useMemo,
  useState,
  ReactNode,
} from "react";

type User = {
  id: string;
  name: string;
  email: string;
};

type AuthContextValue = {
  user: User | null;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  async function signIn(email: string, password: string) {
    if (!email || !password) {
      throw new Error("Informe email e senha.");
    }

    await new Promise((resolve) => setTimeout(resolve, 700));

    setUser({
      id: "user-1",
      name: "Candidato",
      email,
    });
  }

  function signOut() {
    setUser(null);
  }

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      signIn,
      signOut,
    }),
    [user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
```

### O que trocar depois

Substitua o corpo de `signIn()` pela sua autenticação real:

- API própria;
- Supabase;
- Firebase Auth;
- NextAuth;
- Keycloak;
- qualquer backend proprietário.

---

## 6. Tela de login

Crie `src/pages/LoginPage.tsx`.

Essa tela precisa comunicar:

- seriedade;
- clareza;
- foco;
- baixa distração.

Evite estética infantil ou excessivamente “startup”.

### Código

```tsx
import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, Scale } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { LoginTransition } from "@/components/auth/LoginTransition";

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showTransition, setShowTransition] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await signIn(email, password);
      setShowTransition(true);
    } catch (err: any) {
      setError(err.message || "Falha ao autenticar.");
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[hsl(var(--background))]">
      <LoginTransition
        active={showTransition}
        onComplete={() => navigate("/dashboard")}
      />

      <div className="platform-noise" />

      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.12),transparent_25%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.03),transparent_20%)]" />

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/[0.08] md:grid-cols-2"
        >
          <div className="glass-surface flex flex-col justify-center px-8 py-10 md:px-12">
            <div className="mb-8">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.04]">
                <Scale className="h-6 w-6 text-[hsl(var(--primary))]" />
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-white">
                Simulação de Prova Oral
              </h1>
              <p className="mt-2 text-sm text-white/55">
                Entre para iniciar seus treinos, revisar arguições e acompanhar seu desempenho.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error ? (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                  {error}
                </div>
              ) : null}

              <div className="space-y-2">
                <label className="text-sm text-white/70">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 text-white outline-none transition focus:border-[hsl(var(--primary))]/60"
                  placeholder="seu@email.com"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm text-white/70">Senha</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 pr-12 text-white outline-none transition focus:border-[hsl(var(--primary))]/60"
                    placeholder="Sua senha"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,hsl(var(--primary)),hsl(var(--primary-glow)))] px-5 text-sm font-semibold text-[hsl(var(--primary-foreground))] transition hover:opacity-95 disabled:opacity-60"
              >
                {loading ? "Entrando..." : "Entrar"}
                {!loading ? <ArrowRight size={16} /> : null}
              </button>
            </form>
          </div>

          <div className="hidden min-h-[540px] flex-col justify-between bg-[linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.02))] p-10 md:flex">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-white/35">
                Preparação estratégica
              </p>
              <h2 className="mt-4 max-w-sm text-3xl font-semibold leading-tight text-white">
                Treine como se estivesse diante da banca.
              </h2>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
                <p className="text-sm text-white/80">
                  Simulações por tema, tempo de resposta, gravação, feedback e histórico de evolução.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <p className="text-xs text-white/45">Módulos</p>
                  <p className="mt-2 text-lg font-semibold text-white">Direito Penal</p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <p className="text-xs text-white/45">Modo</p>
                  <p className="mt-2 text-lg font-semibold text-white">Arguição oral</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
```

### O que este login acerta

- divide bem branding e formulário;
- comunica propósito do produto;
- já encaixa no universo da prova oral;
- deixa a conexão da autenticação simples de trocar.

---

## 7. Sidebar da área autenticada

Crie `src/components/layout/AppSidebar.tsx`.

Esse componente deve ser simples, previsível e desacoplado.

### Código

```tsx
import { useState } from "react";
import { NavLink } from "react-router-dom";
import { Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { sidebarItems } from "@/config/sidebar-items";

type AppSidebarProps = {
  collapsed: boolean;
  onToggleCollapse: () => void;
};

export function AppSidebar({
  collapsed,
  onToggleCollapse,
}: AppSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const content = (
    <div
      className={`sidebar-glass flex h-full flex-col text-[hsl(var(--sidebar-foreground))] ${
        collapsed ? "w-[72px]" : "w-64"
      }`}
    >
      <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-4">
        <div className={`overflow-hidden transition-all ${collapsed ? "w-0" : "w-auto"}`}>
          {!collapsed ? (
            <div>
              <p className="text-sm font-semibold text-white">Prova Oral</p>
              <p className="text-xs text-[hsl(var(--sidebar-muted))]">
                Delegado de Polícia
              </p>
            </div>
          ) : null}
        </div>

        <button
          onClick={onToggleCollapse}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/60 hover:bg-white/[0.06] hover:text-white"
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {sidebarItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.key}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                [
                  "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition",
                  isActive
                    ? "bg-[hsl(var(--sidebar-accent))] text-[hsl(var(--sidebar-accent-foreground))]"
                    : "text-white/65 hover:bg-white/[0.05] hover:text-white",
                  collapsed ? "justify-center" : "",
                ].join(" ")
              }
            >
              <Icon size={18} className="shrink-0" />
              {!collapsed ? <span>{item.label}</span> : null}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      <div className="fixed left-3 top-3 z-50 lg:hidden">
        <button
          onClick={() => setMobileOpen(true)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-black/30 text-white backdrop-blur"
        >
          <Menu size={18} />
        </button>
      </div>

      <aside className="fixed inset-y-0 left-0 z-40 hidden lg:block">
        {content}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0">
            <div className="relative h-full">
              {content}
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.06] text-white"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
```

### O que esse sidebar entrega

- versão desktop fixa;
- versão mobile em drawer;
- modo expandido e colapsado;
- destaque de rota ativa;
- independência de API.

---

## 8. Topbar

Crie `src/components/layout/AppTopbar.tsx`.

### Código

```tsx
import { useAuth } from "@/contexts/AuthContext";

export function AppTopbar() {
  const { user, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/[0.06] bg-[rgba(8,12,20,0.72)] px-6 backdrop-blur-xl">
      <div>
        <p className="text-sm text-white/45">Área do candidato</p>
        <h1 className="text-base font-semibold text-white">
          Preparação para Prova Oral
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="text-sm text-white">{user?.name ?? "Usuário"}</p>
          <p className="text-xs text-white/45">{user?.email}</p>
        </div>

        <button
          onClick={signOut}
          className="rounded-lg border border-white/[0.08] px-3 py-2 text-sm text-white/70 hover:bg-white/[0.05] hover:text-white"
        >
          Sair
        </button>
      </div>
    </header>
  );
}
```

---

## 9. Shell autenticado

Crie `src/components/layout/AppShell.tsx`.

Esse é o layout principal da área logada.

### Código

```tsx
import { Outlet, Navigate } from "react-router-dom";
import { useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { AppTopbar } from "@/components/layout/AppTopbar";

const SIDEBAR_KEY = "oral_exam_sidebar_collapsed";

export function AppShell() {
  const { isAuthenticated } = useAuth();

  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem(SIDEBAR_KEY) === "true";
  });

  const contentPadding = useMemo(() => {
    return collapsed ? "lg:pl-[72px]" : "lg:pl-64";
  }, [collapsed]);

  function toggleCollapse() {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_KEY, String(next));
      return next;
    });
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      <div className="platform-noise" />

      <AppSidebar
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
      />

      <div className={`${contentPadding} transition-[padding] duration-300`}>
        <AppTopbar />
        <main className="page-enter px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
```

### O ponto técnico mais importante

O conteúdo principal precisa compensar a largura do sidebar com `padding-left`.

Sem isso:

- o sidebar sobrepõe o conteúdo;
- a área útil fica quebrada;
- a transição colapsado/expandido fica ruim.

---

## 10. Rotas protegidas

Crie `src/app/AppRouter.tsx`.

### Código

```tsx
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import LoginPage from "@/pages/LoginPage";

function DashboardPage() {
  return <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6">Dashboard</div>;
}

function SimulationsPage() {
  return <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6">Simulações</div>;
}

function SubjectsPage() {
  return <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6">Matérias</div>;
}

function QuestionsPage() {
  return <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6">Perguntas</div>;
}

function PerformancePage() {
  return <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6">Desempenho</div>;
}

function SettingsPage() {
  return <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6">Configurações</div>;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/simulacoes" element={<SimulationsPage />} />
          <Route path="/materias" element={<SubjectsPage />} />
          <Route path="/perguntas" element={<QuestionsPage />} />
          <Route path="/desempenho" element={<PerformancePage />} />
          <Route path="/configuracoes" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
```

---

## 11. Exemplo de dashboard coerente com prova oral

Quando for montar a primeira tela interna, recomendo este conteúdo:

- próxima simulação agendada;
- última nota;
- desempenho por disciplina;
- número de respostas gravadas;
- lista de temas críticos;
- botão “Iniciar nova arguição”.

Exemplo simples:

```tsx
export default function DashboardPage() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
      <section className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6">
        <p className="text-sm text-white/45">Resumo</p>
        <h2 className="mt-2 text-2xl font-semibold text-white">
          Sua preparação oral em andamento
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.06] bg-black/20 p-4">
            <p className="text-xs text-white/45">Simulações realizadas</p>
            <p className="mt-2 text-2xl font-semibold">18</p>
          </div>
          <div className="rounded-2xl border border-white/[0.06] bg-black/20 p-4">
            <p className="text-xs text-white/45">Média geral</p>
            <p className="mt-2 text-2xl font-semibold">8,4</p>
          </div>
          <div className="rounded-2xl border border-white/[0.06] bg-black/20 p-4">
            <p className="text-xs text-white/45">Tempo médio</p>
            <p className="mt-2 text-2xl font-semibold">4m12s</p>
          </div>
        </div>
      </section>

      <aside className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-6">
        <p className="text-sm text-white/45">Próxima ação</p>
        <h3 className="mt-2 text-lg font-semibold">Nova arguição</h3>
        <p className="mt-2 text-sm text-white/55">
          Inicie agora uma simulação com perguntas de Direito Processual Penal.
        </p>
        <button className="mt-6 rounded-xl bg-[hsl(var(--primary))] px-4 py-3 text-sm font-semibold text-[hsl(var(--primary-foreground))]">
          Iniciar simulação
        </button>
      </aside>
    </div>
  );
}
```

---

## 12. O que adaptar para ficar realmente útil no seu produto

Os componentes acima resolvem o visual e a arquitetura. Para transformar isso em produto real de prova oral, você precisa conectar:

### A. Módulo de simulação

Criar uma página de simulação com:

- enunciado da pergunta;
- cronômetro;
- gravação de áudio;
- botão de encerrar;
- envio da resposta;
- feedback posterior.

### B. Histórico

Registrar:

- data;
- tema;
- duração;
- nota;
- comentários;
- transcrição, se houver.

### C. Desempenho

Exibir:

- média por disciplina;
- evolução temporal;
- pontos fracos recorrentes;
- tempo de resposta médio;
- taxa de respostas incompletas.

### D. Banco de perguntas

Estruture cada pergunta com:

```ts
type OralQuestion = {
  id: string;
  subject: string;
  topic: string;
  difficulty: "baixa" | "media" | "alta";
  prompt: string;
  expectedPoints: string[];
  idealSeconds: number;
};
```

Isso já prepara a base para treinos inteligentes.

---

## 13. O que não fazer

### Não fazer 1

Não copie uma sidebar genérica cheia de regras antes de estabilizar suas rotas reais.

### Não fazer 2

Não comece com menu por API sem ter casos concretos de personalização.

### Não fazer 3

Não misture:

- autenticação;
- layout;
- analytics;
- permissões;
- badges;
- recursos premium

em um único componente.

### Não fazer 4

Não use uma tela de login visualmente “edtech infantil”. O produto é para carreira jurídica e policial. A linguagem precisa ser sóbria, técnica e segura.

---

## 14. Checklist de implementação

- criar `theme.css` com tokens e glassmorphism
- criar `sidebar-items.ts`
- criar `LogoLoader.tsx`
- criar `LoginTransition.tsx`
- criar `AuthContext.tsx`
- criar `LoginPage.tsx`
- criar `AppSidebar.tsx`
- criar `AppTopbar.tsx`
- criar `AppShell.tsx`
- criar `AppRouter.tsx`
- criar páginas placeholders
- integrar autenticação real
- testar comportamento desktop
- testar comportamento mobile
- validar persistência do sidebar colapsado
- validar redirecionamento pós-login

---

## 15. Decisão final recomendada

Para a sua aplicação de simulação de prova oral, a abordagem correta é esta:

1. reconstruir do zero a estrutura com base na ideia visual;
2. manter a UI desacoplada da lógica;
3. começar com menu estático;
4. integrar autenticação em seguida;
5. só depois adicionar gravação, histórico, pontuação e inteligência de avaliação.

Se você tentar fazer tudo de uma vez, vai criar uma interface pesada e acoplada antes de validar o fluxo principal do produto.

Se você fizer nesta ordem, terá uma base limpa, profissional e pronta para crescer.
